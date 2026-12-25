import { pinyin } from "pinyin-pro";
import type { JSX } from "solid-js";
import { createEffect, createMemo, Index, Show } from "solid-js";
import type { Language } from "../engine/session";
import type { TypingSnapshot } from "../engine/typing";

const CJK_CHAR = /^[\u3400-\u9fff]$/;

function formatVisibleChar(ch: string): string {
  if (ch === " ") return "␣";
  if (ch === "\t") return "→";
  if (ch === "\n") return "↵";
  return ch;
}

export interface TypingAreaProps {
  typing: TypingSnapshot;
  /**
   * Show faint glyphs in place of invisible chars (space → ·, tab → →,
   * newline → ↵). Controlled by the Appearance → "Show whitespace
   * markers" toggle. When false the markers are suppressed via a
   * single CSS rule (`.typing-area--no-ws .char::before { content: none }`),
   * so toggling is just a class flip — no re-render of the char grid.
   */
  showWhitespace: boolean;
  /** Active practice language (`"en"` or `"zh"`). Defaults to `"en"`. */
  lang?: Language;
  /** Render tone-marked pinyin above Chinese characters. */
  showPinyin?: boolean;
  /** Live IME composing text (e.g. raw Pinyin letters before committing). */
  composingText?: string;
  /** Notifies the host whenever the current-character DOM node moves (for IME anchoring). */
  onCurrentCharEl?: (el: HTMLElement | null) => void;
}

/**
 * Renders the text to type, one span per character. The span list is
 * length-stable for a run, so `<Index>` keeps the DOM nodes and only the
 * `classList` accessors re-run when the snapshot changes — keystroke updates
 * touch the minimum amount of DOM.
 *
 * The char array and optional pinyin array are memoised on `expected`: a
 * per-keystroke snapshot tick must not recreate them, only the per-position
 * class accessors should re-run.
 */
export function TypingArea(props: TypingAreaProps): JSX.Element {
  let containerRef: HTMLElement | undefined;

  const expected = createMemo(() => props.typing.expected);
  const chars = createMemo(() => [...expected()]);
  const isZh = createMemo(() => props.lang === "zh");
  const withPinyin = createMemo(() => isZh() && Boolean(props.showPinyin));

  const pinyins = createMemo<readonly string[]>(() => {
    if (!withPinyin()) return [];
    const text = expected();
    const arr = pinyin(text, { type: "array", nonZh: "consecutive" });
    // `pinyin(text, { type: "array" })` with nonZh="consecutive" groups ASCII runs;
    // when we want 1:1 alignment with `chars()`, use `nonZh: "spaced"` or map per char
    // if lengths diverge.
    if (arr.length === text.length) {
      return arr;
    }
    return [...text].map((ch) => (CJK_CHAR.test(ch) ? pinyin(ch) : ""));
  });

  // Notify host whenever the active cursor position changes so the hidden IME
  // input can follow `.char--current` and anchor the OS candidate window.
  createEffect(() => {
    void props.typing.pos;
    void expected();
    if (!props.onCurrentCharEl || !containerRef) return;
    const active = containerRef.querySelector<HTMLElement>(".char--current");
    props.onCurrentCharEl(active);
  });

  return (
    <section
      ref={containerRef}
      class="typing-area"
      classList={{
        "typing-area--no-ws": !props.showWhitespace,
        "typing-area--zh": isZh(),
        "typing-area--pinyin": withPinyin(),
      }}
      aria-label={isZh() ? "中文打字区" : "typing area"}
    >
      <Index each={chars()}>
        {(char, index) => {
          const typedMistake = () =>
            props.typing.statuses[index] === "incorrect"
              ? (props.typing.typedChars?.[index] ?? null)
              : null;
          return (
            <span
              classList={{
                char: true,
                "char--correct": props.typing.statuses[index] === "correct",
                "char--incorrect": props.typing.statuses[index] === "incorrect",
                "char--has-mistake": typedMistake() !== null,
                "char--current": index === props.typing.pos,
                "char--space": char() === " ",
                "char--tab": char() === "\t",
                "char--newline": char() === "\n",
                "char--with-pinyin": withPinyin() && char() !== "\n",
              }}
            >
              <Show when={withPinyin() && char() !== "\n"}>
                <span class="char__pinyin" aria-hidden="true">
                  {CJK_CHAR.test(char()) ? (pinyins()[index] ?? "") : "\u00A0"}
                </span>
              </Show>
              <Show when={index === props.typing.pos && props.composingText}>
                <span class="char__composing" aria-hidden="true">
                  {props.composingText}
                </span>
              </Show>
              <span class={withPinyin() ? "char__glyph" : undefined}>
                {typedMistake() !== null ? formatVisibleChar(typedMistake() as string) : char()}
              </span>
              <Show when={typedMistake() !== null}>
                <span class="char__expected-hint" aria-hidden="true">
                  {formatVisibleChar(char())}
                </span>
              </Show>
            </span>
          );
        }}
      </Index>
    </section>
  );
}
