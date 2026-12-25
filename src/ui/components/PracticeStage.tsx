import type { Accessor, JSX } from "solid-js";
import { createEffect, createSignal, onMount, Show } from "solid-js";
import type { Language, SessionSnapshot } from "../../engine/session";
import type { ChannelName } from "../../io";
import { EN_CHANNELS, KEY_SOUND_PACKS, ZH_CHANNELS } from "../../io";
import { createKeyboardToggle } from "../hooks/use-keyboard-toggle";
import { soundPackLabel, uiStrings } from "../i18n";
import { TypingArea } from "../TypingArea";
import { InlineSegRadio } from "./InlineSegRadio";
import type { KeyboardLayoutName } from "./keyboard-layouts";
import type { KeyMap } from "./keymaps";
import { OnScreenKeyboard } from "./OnScreenKeyboard";

/**
 * True iff this device has only a coarse pointer (touch, no mouse).
 * The on-screen keyboard is redundant on phones — the OS keyboard is the
 * thing the user is actually pressing — so we hide the toggle there.
 */
function isTouchOnly(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(pointer: coarse) and (hover: none)").matches;
}

const SOUND_OPTIONS_EN = KEY_SOUND_PACKS.map((p) => ({ value: p.name, label: p.label }));
const SOUND_OPTIONS_ZH = KEY_SOUND_PACKS.map((p) => ({
  value: p.name,
  label: soundPackLabel(p.name, p.label, "zh"),
}));
const EN_SOURCE_OPTIONS: ReadonlyArray<{ value: ChannelName; label: string }> = EN_CHANNELS.map(
  (c) => ({
    value: c.name,
    label: c.label,
  }),
);
const ZH_SOURCE_OPTIONS: ReadonlyArray<{ value: ChannelName; label: string }> = ZH_CHANNELS.map(
  (c) => ({
    value: c.name,
    label: c.labelZh,
  }),
);
const LANG_OPTIONS_EN: ReadonlyArray<{ value: Language; label: string }> = [
  { value: "en", label: "EN" },
  { value: "zh", label: "中文" },
];
const LANG_OPTIONS_ZH: ReadonlyArray<{ value: Language; label: string }> = [
  { value: "en", label: "英文" },
  { value: "zh", label: "中文" },
];

export interface PracticeStageProps {
  snap: SessionSnapshot;
  /** Active practice language (`"en"` or `"zh"`). */
  language: Language;
  /** Switch between English and Chinese practice. */
  onLanguageChange: (lang: Language) => void;
  /** Whether pinyin annotations are shown above Chinese characters. */
  showPinyin: boolean;
  /** Toggle pinyin annotations in Chinese mode. */
  onTogglePinyin: () => void;
  /** Which physical layout to render on the on-screen keyboard. */
  keyboardLayout: KeyboardLayoutName;
  /** Active character keymap — `qwerty` / `colemak` / `dvorak`. Purely visual. */
  keymap: KeyMap;
  /** Active sound pack name. */
  keySoundPack: string;
  /** Live override from the inline picker. Mirrors the Settings preference. */
  onKeySoundPackChange: (name: string) => void;
  /** Active English corpus channel — drives which source feeds the next English passage. */
  corpusChannel: ChannelName;
  /** Live override from the inline picker. Persists to localStorage. */
  onCorpusChannelChange: (channel: ChannelName) => void;
  /** Active Chinese corpus channel — drives which source feeds the next Chinese passage. */
  zhCorpusChannel: ChannelName;
  /** Live override from the inline picker for Chinese mode. */
  onZhCorpusChannelChange: (channel: ChannelName) => void;
  /** Currently-held keys, sourced from the shared `KeyEventBus`. */
  pressedKeys: Accessor<ReadonlySet<string>>;
  /** Receive the hidden input element so the parent can refocus on tap. */
  bindHiddenInput: (el: HTMLInputElement) => void;
  /** Fired when the user taps the stage on mobile or Chinese mode — refocuses hidden input. */
  onStageTap: () => void;
  /** A printable character was committed via the soft-keyboard `beforeinput` path. */
  onSoftKeyboardChar: (char: string, timeStamp: number) => void;
  /** A multi-character IME commit (Chinese phrase or direct char in IME mode). */
  onImeCommit: (text: string, timeStamp: number) => void;
  /** Backspace was committed via the soft-keyboard or IME input path. */
  onSoftKeyboardBackspace: () => void;
  /** Render faint glyphs in place of invisible chars (space/tab/newline). */
  showWhitespace: boolean;
  /**
   * Fired when the user pastes text into the inline "custom test"
   * field and hits Run. The host installs it as a one-off passage on
   * the Session (no Library save) and restarts the run.
   */
  onCustomText: (text: string) => void;
}

/**
 * Practice screen: the typing surface, an optional on-screen keyboard
 * (subsumes the old per-letter heatmap), and the hidden-input capture
 * used for both mobile soft-keyboards and desktop Chinese IME composition.
 */
export function PracticeStage(props: PracticeStageProps): JSX.Element {
  const keyboard = createKeyboardToggle();
  const touchOnly = isTouchOnly();
  const [composingText, setComposingText] = createSignal("");
  const [imePos, setImePos] = createSignal<{ top: number; left: number } | null>(null);

  let imeInputEl: HTMLInputElement | undefined;
  let isComposing = false;

  const s = () => uiStrings(props.language);
  const isZh = () => props.language === "zh" || props.snap.lang === "zh";

  const focusImeInput = (): void => {
    if (isZh() && imeInputEl) {
      imeInputEl.focus({ preventScroll: true });
    }
  };

  onMount(() => {
    focusImeInput();
  });

  // Auto-focus the IME input whenever switching into Chinese mode or starting a new Chinese run.
  createEffect(() => {
    const zh = isZh();
    void props.snap.typing.expected;
    if (zh) {
      setComposingText("");
      isComposing = false;
      if (imeInputEl) {
        imeInputEl.value = "";
        imeInputEl.focus({ preventScroll: true });
      }
    }
  });

  const handleCurrentCharEl = (el: HTMLElement | null): void => {
    if (!el || !isZh()) return;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      setImePos({ top: Math.round(rect.bottom), left: Math.round(rect.left) });
    }
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: tap-to-refocus handler for mobile soft-keyboard and Chinese IME input.
    <main
      class="stage"
      onClick={() => {
        if (touchOnly || isZh()) {
          props.onStageTap();
        }
        focusImeInput();
      }}
    >
      <input
        ref={(el) => {
          imeInputEl = el;
          props.bindHiddenInput(el);
        }}
        class={isZh() ? "ime-input" : "sr-only"}
        style={
          isZh() && imePos()
            ? { top: `${imePos()?.top ?? 0}px`, left: `${imePos()?.left ?? 0}px` }
            : undefined
        }
        type="text"
        inputMode="text"
        autocapitalize="none"
        autocorrect="off"
        autocomplete="off"
        spellcheck={false}
        tabindex={isZh() ? 0 : -1}
        aria-label={isZh() ? "中文输入法捕获框" : "typing capture"}
        onCompositionStart={() => {
          isComposing = true;
          setComposingText("");
        }}
        onCompositionUpdate={(event) => {
          setComposingText(event.data ?? "");
        }}
        onCompositionEnd={(event) => {
          isComposing = false;
          setComposingText("");
          const committed = event.data || event.currentTarget.value;
          event.currentTarget.value = "";
          if (committed.length > 0 && isZh()) {
            props.onImeCommit(committed, performance.now());
          }
        }}
        onKeyDown={(event) => {
          if (!isZh()) return;
          if (isComposing || event.isComposing || event.keyCode === 229) return;
          if (event.key === "Backspace") {
            event.preventDefault();
            props.onSoftKeyboardBackspace();
          }
        }}
        onInput={(event) => {
          if (isComposing) return;
          const val = event.currentTarget.value;
          event.currentTarget.value = "";
          if (isZh() && val.length > 0) {
            props.onImeCommit(val, performance.now());
          }
        }}
        onBeforeInput={(event) => {
          if (isZh()) {
            // In Chinese mode, compositionend + onInput handle text commits and
            // onKeyDown handles Backspace; avoid double-firing via beforeinput.
            return;
          }
          if (event.inputType === "deleteContentBackward") {
            event.preventDefault();
            props.onSoftKeyboardBackspace();
            return;
          }
          if (event.inputType === "insertText" && event.data) {
            event.preventDefault();
            for (const ch of event.data) {
              props.onSoftKeyboardChar(ch, performance.now());
            }
          }
        }}
      />

      <TypingArea
        typing={props.snap.typing}
        showWhitespace={props.showWhitespace}
        lang={props.snap.lang}
        showPinyin={props.showPinyin}
        composingText={isZh() ? composingText() : ""}
        onCurrentCharEl={handleCurrentCharEl}
      />

      <Show when={props.snap.remainingSec !== null}>
        <output class="countdown" aria-label="time remaining">
          <span class="countdown__value">{Math.ceil(props.snap.remainingSec ?? 0)}</span>
          <span class="countdown__unit">{isZh() ? "秒" : "s"}</span>
        </output>
      </Show>

      <Show when={!isZh() && keyboard.visible()}>
        <OnScreenKeyboard
          layout={props.keyboardLayout}
          keymap={props.keymap}
          plan={props.snap.plan}
          pressed={props.pressedKeys}
        />
      </Show>

      <Show when={!isZh() && props.snap.plan?.focus}>
        {(focus) => (
          <p class="focus-hint">
            {s().weakest}: <b>{focus()}</b>
          </p>
        )}
      </Show>

      <div class="practice-hints">
        <div class="practice-hints__row">
          <InlineSegRadio
            label={s().langLabel}
            options={props.language === "zh" ? LANG_OPTIONS_ZH : LANG_OPTIONS_EN}
            value={props.language}
            onChange={props.onLanguageChange}
          />
          <Show
            when={props.language === "zh"}
            fallback={
              <InlineSegRadio
                label={s().sourceLabel}
                options={EN_SOURCE_OPTIONS}
                value={props.corpusChannel}
                onChange={props.onCorpusChannelChange}
              />
            }
          >
            <InlineSegRadio
              label={s().sourceLabel}
              options={ZH_SOURCE_OPTIONS}
              value={props.zhCorpusChannel}
              onChange={props.onZhCorpusChannelChange}
            />
          </Show>
          <InlineSegRadio
            label={s().soundLabel}
            options={props.language === "zh" ? SOUND_OPTIONS_ZH : SOUND_OPTIONS_EN}
            value={props.keySoundPack}
            onChange={props.onKeySoundPackChange}
          />
        </div>

        <div class="practice-hints__row">
          <p class="hint">
            <kbd>Tab</kbd> {s().tabRestartHint}
          </p>
          <Show when={props.language === "zh"}>
            <button
              type="button"
              class="hint-button"
              aria-pressed={props.showPinyin}
              onClick={(e) => {
                e.stopPropagation();
                props.onTogglePinyin();
                focusImeInput();
              }}
            >
              {props.showPinyin ? s().hidePinyin : s().showPinyin}
            </button>
          </Show>
          <Show when={!touchOnly && !isZh()}>
            <button
              type="button"
              class="hint-button"
              aria-pressed={keyboard.visible()}
              onClick={() => keyboard.toggle()}
            >
              {keyboard.visible() ? s().hideKeyboard : s().showKeyboard}
            </button>
          </Show>
          <CustomTextInline lang={props.language} onSubmit={props.onCustomText} />
        </div>
      </div>
    </main>
  );
}

/**
 * Inline "custom text" affordance — opens a small textarea overlay
 * where the user pastes a paragraph and hits Run. Distinct from the
 * Library because the text is NOT saved; it's a one-off for this run.
 */
function CustomTextInline(props: {
  lang: Language;
  onSubmit: (text: string) => void;
}): JSX.Element {
  const [open, setOpen] = createSignal(false);
  const [text, setText] = createSignal("");
  const s = () => uiStrings(props.lang);
  const submit = (): void => {
    const t = text().trim();
    if (t.length === 0) return;
    props.onSubmit(t);
    setText("");
    setOpen(false);
  };
  return (
    <Show
      when={open()}
      fallback={
        <button
          type="button"
          class="hint-button"
          aria-label="paste custom text"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
        >
          {s().customText}
        </button>
      }
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: stop-propagation only; no behavior added. */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: stopPropagation prevents parent click from stealing focus from textarea. */}
      <div
        class="custom-text"
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <textarea
          class="field__input custom-text__input"
          placeholder={s().customTextPlaceholder}
          value={text()}
          onInput={(e) => setText(e.currentTarget.value)}
          rows={3}
          autofocus
        />
        <div class="custom-text__actions">
          <button
            type="button"
            class="btn btn--primary"
            onClick={submit}
            disabled={text().trim().length === 0}
          >
            {s().run}
          </button>
          <button type="button" class="btn" onClick={() => setOpen(false)}>
            {s().cancel}
          </button>
        </div>
      </div>
    </Show>
  );
}
