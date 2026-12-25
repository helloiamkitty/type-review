import type { JSX } from "solid-js";
import { createSignal, Show } from "solid-js";
import { UI_BOUNDS } from "../engine/bounds";
import type { Language, Mode, PassageLength, ProfileSettings, TestMode } from "../engine/session";
import { KEY_SOUND_PACKS } from "../io";
import type { KeyboardLayoutName } from "./components/keyboard-layouts";
import type { KeyMap } from "./components/keymaps";
import { RadioGroup } from "./components/RadioGroup";
import { soundPackLabel, uiStrings } from "./i18n";
import type { Theme } from "./theme";

const WORD_COUNTS = [10, 25, 30, 50] as const;
type WordCount = (typeof WORD_COUNTS)[number];

const ZH_WORD_COUNTS = [30, 60, 100, 200] as const;
type ZhWordCount = (typeof ZH_WORD_COUNTS)[number];

const LANGUAGE_OPTIONS: ReadonlyArray<{ value: Language; label: string }> = [
  { value: "en", label: "English" },
  { value: "zh", label: "中文" },
];

const MODE_OPTIONS = [
  { value: "adaptive" as Mode, label: "adaptive" },
  { value: "benchmark" as Mode, label: "benchmark" },
];
const WORD_OPTIONS = WORD_COUNTS.map((count) => ({ value: count, label: String(count) }));
const ZH_WORD_OPTIONS = ZH_WORD_COUNTS.map((count) => ({
  value: count,
  label: `${count} 字`,
}));
const TEST_MODE_OPTIONS = [
  { value: "words" as TestMode, label: "words" },
  { value: "time" as TestMode, label: "time" },
];
const TIME_DURATIONS = [15, 30, 60, 120] as const;
const TIME_OPTIONS = TIME_DURATIONS.map((s) => ({ value: s as number, label: `${s} s` }));
const PASSAGE_LENGTH_OPTIONS = [
  { value: "any" as PassageLength, label: "any" },
  { value: "short" as PassageLength, label: "short" },
  { value: "medium" as PassageLength, label: "medium" },
  { value: "long" as PassageLength, label: "long" },
];
const THEME_OPTIONS = [
  { value: "dark" as Theme, label: "dark" },
  { value: "light" as Theme, label: "light" },
  { value: "sepia" as Theme, label: "sepia" },
  { value: "high-contrast" as Theme, label: "high contrast" },
];
const KEYBOARD_LAYOUT_OPTIONS = [
  { value: "mac" as KeyboardLayoutName, label: "mac" },
  { value: "windows" as KeyboardLayoutName, label: "windows" },
];
const KEYMAP_OPTIONS = [
  { value: "qwerty" as KeyMap, label: "qwerty" },
  { value: "colemak" as KeyMap, label: "colemak" },
  { value: "dvorak" as KeyMap, label: "dvorak" },
];
const THEME_OPTIONS_ZH = [
  { value: "dark" as Theme, label: "深色" },
  { value: "light" as Theme, label: "浅色" },
  { value: "sepia" as Theme, label: "护眼" },
  { value: "high-contrast" as Theme, label: "高对比" },
];
const SOUND_PACK_OPTIONS = KEY_SOUND_PACKS.map((p) => ({ value: p.name, label: p.label }));
const SOUND_PACK_OPTIONS_ZH = KEY_SOUND_PACKS.map((p) => ({
  value: p.name,
  label: soundPackLabel(p.name, p.label, "zh"),
}));

type SettingsTab = "practice" | "appearance" | "sound" | "data";
const TAB_LABELS: ReadonlyArray<{ value: SettingsTab; label: string }> = [
  { value: "practice", label: "practice" },
  { value: "appearance", label: "appearance" },
  { value: "sound", label: "sound" },
  { value: "data", label: "data" },
];

function clamp(value: number, lo: number, hi: number, integer: boolean, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  const v = integer ? Math.round(value) : value;
  return Math.min(hi, Math.max(lo, v));
}

export interface SettingsProps {
  initial: ProfileSettings;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  keyboardLayout: KeyboardLayoutName;
  onKeyboardLayoutChange: (layout: KeyboardLayoutName) => void;
  /** Active character keymap — qwerty / colemak / dvorak. Purely visual. */
  keymap: KeyMap;
  onKeymapChange: (next: KeyMap) => void;
  /** Active sound pack name. Applies immediately (not draft) so audio preview works. */
  keySoundPack: string;
  onKeySoundPackChange: (name: string) => void;
  /** Master volume 0..1. Applies immediately. */
  keySoundVolume: number;
  onKeySoundVolumeChange: (value: number) => void;
  /** Whether the typing area renders faint markers for invisible chars. */
  showWhitespace: boolean;
  onShowWhitespaceChange: (next: boolean) => void;
  onSave: (settings: ProfileSettings) => void;
  /** Trigger a download of the persisted profile as JSON. App wires the file write. */
  onExport: () => void;
  /**
   * Import a profile JSON exported earlier. The handler validates and
   * overwrites the current profile, then reloads. Caller asks for
   * confirmation since this is destructive.
   */
  onImport: (file: File) => void;
  /** Wipe the persisted profile after the user confirms. App handles the actual reset. */
  onReset: () => void;
}

/**
 * Settings screen. Three sections per the design system:
 *   1. Practice — adaptive vs benchmark, target WPM, words per run, stop-on-error
 *   2. Appearance — theme, keyboard layout, keymap
 *   3. Sound — sound pack, volume
 *   4. Data — export, reset
 *
 * Every control applies immediately — no save / cancel cycle. Theme,
 * layout, keymap, sound, and volume call their props handlers directly
 * on change. Practice-section controls live in local signals (the UI
 * source of truth) and call `props.onSave` after each edit with the
 * full settings object rebuilt from those signals.
 */
export function Settings(props: SettingsProps): JSX.Element {
  // Local signals are the UI source of truth for the practice section.
  // `props.initial` is captured at mount and won't auto-react to session
  // updates, so we mirror it here and propagate every change up.
  const [mode, setModeSignal] = createSignal<Mode>(props.initial.mode);
  const [targetWpm, setTargetWpmSignal] = createSignal(props.initial.targetWpm);
  const [wordCount, setWordCountSignal] = createSignal<WordCount>(
    props.initial.wordCount as WordCount,
  );
  const [stopOnError, setStopOnErrorSignal] = createSignal(props.initial.stopOnError);
  const [noBackspace, setNoBackspaceSignal] = createSignal(props.initial.noBackspace);
  const [passageLength, setPassageLengthSignal] = createSignal<PassageLength>(
    props.initial.passageLength,
  );
  const [testMode, setTestModeSignal] = createSignal<TestMode>(props.initial.testMode);
  // Stored as number, not TimeDuration: an imported profile may have a
  // duration outside the four preset options (15/30/60/120) but still
  // valid per SETTINGS_BOUNDS (5..600). Coercing to the enum here would
  // silently overwrite the user's real value on the next save.
  const [testDuration, setTestDurationSignal] = createSignal<number>(props.initial.testDurationSec);
  const [includeNumbers, setIncludeNumbersSignal] = createSignal(props.initial.includeNumbers);
  const [includePunctuation, setIncludePunctuationSignal] = createSignal(
    props.initial.includePunctuation,
  );
  const [language, setLanguageSignal] = createSignal<Language>(props.initial.language ?? "en");
  const [zhWordCount, setZhWordCountSignal] = createSignal<ZhWordCount>(
    (props.initial.zhWordCount ?? 60) as ZhWordCount,
  );
  const [zhIncludePunctuation, setZhIncludePunctuationSignal] = createSignal(
    props.initial.zhIncludePunctuation ?? true,
  );
  const [zhLenientPunctuation, setZhLenientPunctuationSignal] = createSignal(
    props.initial.zhLenientPunctuation ?? true,
  );
  const [zhShowPinyin, setZhShowPinyinSignal] = createSignal(props.initial.zhShowPinyin ?? false);

  const s = () => uiStrings(language());
  const isZh = () => language() === "zh";

  /** Build the full ProfileSettings from current signal values and persist. */
  const applyAll = (): void => {
    props.onSave({
      ...props.initial,
      mode: mode(),
      targetWpm: clamp(
        targetWpm(),
        UI_BOUNDS.targetWpm.lo,
        UI_BOUNDS.targetWpm.hi,
        UI_BOUNDS.targetWpm.integer,
        props.initial.targetWpm,
      ),
      wordCount: clamp(
        wordCount(),
        UI_BOUNDS.wordCount.lo,
        UI_BOUNDS.wordCount.hi,
        UI_BOUNDS.wordCount.integer,
        props.initial.wordCount,
      ),
      testMode: testMode(),
      testDurationSec: testDuration(),
      stopOnError: stopOnError(),
      noBackspace: noBackspace(),
      passageLength: passageLength(),
      includeNumbers: includeNumbers(),
      includePunctuation: includePunctuation(),
      language: language(),
      zhWordCount: clamp(
        zhWordCount(),
        UI_BOUNDS.zhWordCount.lo,
        UI_BOUNDS.zhWordCount.hi,
        UI_BOUNDS.zhWordCount.integer,
        props.initial.zhWordCount ?? 60,
      ),
      zhIncludePunctuation: zhIncludePunctuation(),
      zhLenientPunctuation: zhLenientPunctuation(),
      zhShowPinyin: zhShowPinyin(),
    });
  };

  // Every setter mirrors the signal and re-applies the full settings.
  const setMode = (next: Mode): void => {
    setModeSignal(next);
    applyAll();
  };
  const setTargetWpm = (next: number): void => {
    setTargetWpmSignal(next);
    applyAll();
  };
  const setWordCount = (next: WordCount): void => {
    setWordCountSignal(next);
    applyAll();
  };
  const setTestMode = (next: TestMode): void => {
    setTestModeSignal(next);
    applyAll();
  };
  const setTestDuration = (next: number): void => {
    setTestDurationSignal(next);
    applyAll();
  };
  const setStopOnError = (next: boolean): void => {
    setStopOnErrorSignal(next);
    applyAll();
  };
  const setNoBackspace = (next: boolean): void => {
    setNoBackspaceSignal(next);
    applyAll();
  };
  const setPassageLength = (next: PassageLength): void => {
    setPassageLengthSignal(next);
    applyAll();
  };
  const setIncludeNumbers = (next: boolean): void => {
    setIncludeNumbersSignal(next);
    applyAll();
  };
  const setIncludePunctuation = (next: boolean): void => {
    setIncludePunctuationSignal(next);
    applyAll();
  };
  const setLanguage = (next: Language): void => {
    setLanguageSignal(next);
    applyAll();
  };
  const setZhWordCount = (next: ZhWordCount): void => {
    setZhWordCountSignal(next);
    applyAll();
  };
  const setZhIncludePunctuation = (next: boolean): void => {
    setZhIncludePunctuationSignal(next);
    applyAll();
  };
  const setZhLenientPunctuation = (next: boolean): void => {
    setZhLenientPunctuationSignal(next);
    applyAll();
  };
  const setZhShowPinyin = (next: boolean): void => {
    setZhShowPinyinSignal(next);
    applyAll();
  };

  // Active tab is session-local — fresh "practice" each time settings opens.
  // Persisting it is overkill; switching is one click.
  const [activeTab, setActiveTab] = createSignal<SettingsTab>("practice");

  const askReset = (): void => {
    const ok =
      typeof window !== "undefined" && typeof window.confirm === "function"
        ? window.confirm(
            "Reset your profile? This deletes all saved sessions and cannot be undone.",
          )
        : true;
    if (ok) {
      props.onReset();
    }
  };

  const onImportChange = (event: Event): void => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    // Reset the value so picking the SAME file twice still fires `change`.
    input.value = "";
    if (!file) return;
    const ok =
      typeof window !== "undefined" && typeof window.confirm === "function"
        ? window.confirm(
            `Import "${file.name}"? This replaces your current profile (settings + all saved sessions) and cannot be undone.`,
          )
        : true;
    if (ok) {
      props.onImport(file);
    }
  };

  const tabLabel = (tab: SettingsTab): string => {
    switch (tab) {
      case "practice":
        return s().tabPractice;
      case "appearance":
        return s().tabAppearance;
      case "sound":
        return s().tabSound;
      case "data":
        return s().tabData;
    }
  };

  return (
    <div class="settings">
      <h2 class="settings__title">{s().settings}</h2>

      <div class="settings-card">
        <div class="settings-card__tabs" role="tablist" aria-label="settings sections">
          {TAB_LABELS.map((t) => (
            <button
              type="button"
              class="settings-card__tab"
              classList={{ "settings-card__tab--active": activeTab() === t.value }}
              role="tab"
              aria-selected={activeTab() === t.value}
              onClick={() => setActiveTab(t.value)}
            >
              {tabLabel(t.value)}
            </button>
          ))}
        </div>

        <div class="settings-card__panel">
          <Show when={activeTab() === "practice"}>
            <section aria-label="practice">
              <fieldset class="subsection" aria-labelledby="sub-session">
                <h3 id="sub-session" class="label">
                  {isZh() ? "练习" : "session"}
                </h3>

                <div class="field">
                  <span id="lbl-language" class="field__label">
                    {s().practiceLang}
                  </span>
                  <RadioGroup
                    name="language"
                    labelledBy="lbl-language"
                    options={LANGUAGE_OPTIONS}
                    value={language()}
                    onChange={setLanguage}
                    orientation="row"
                  />
                  <p class="field__hint">
                    {isZh()
                      ? "中文模式支持系统输入法跟打（拼音/双拼/五笔）与字/分计速。"
                      : "switch between English typing and Chinese IME typing practice."}
                  </p>
                </div>

                <Show when={!isZh()}>
                  <div class="field">
                    <span id="lbl-mode" class="field__label">
                      mode
                    </span>
                    <RadioGroup
                      name="mode"
                      labelledBy="lbl-mode"
                      options={MODE_OPTIONS}
                      value={mode()}
                      onChange={setMode}
                      orientation="row"
                    />
                    <p class="field__hint">
                      adaptive drills your weak keys. benchmark is a plain timed test.
                    </p>
                  </div>

                  <div class="field">
                    <label class="field__label" for="target-wpm">
                      target speed (wpm)
                    </label>
                    <input
                      id="target-wpm"
                      class="field__input"
                      type="number"
                      min={UI_BOUNDS.targetWpm.lo}
                      max={UI_BOUNDS.targetWpm.hi}
                      value={targetWpm()}
                      onChange={(event) => setTargetWpm(event.currentTarget.valueAsNumber)}
                    />
                    <p class="field__hint">the speed a key must reach to count as mastered.</p>
                  </div>
                </Show>

                <div class="field">
                  <span id="lbl-test-mode" class="field__label">
                    {isZh() ? s().finishBy : "benchmark stops on"}
                  </span>
                  <RadioGroup
                    name="testMode"
                    labelledBy="lbl-test-mode"
                    options={
                      isZh()
                        ? [
                            { value: "words" as TestMode, label: s().charsOption },
                            { value: "time" as TestMode, label: s().timeOption },
                          ]
                        : TEST_MODE_OPTIONS
                    }
                    value={testMode()}
                    onChange={setTestMode}
                    orientation="row"
                  />
                  <p class="field__hint">
                    {isZh()
                      ? "按字数 = 打完固定字数的文章；按时间 = 在倒计时结束前自由输入。"
                      : "words = type a fixed-length passage. time = type freely until the timer runs out."}
                  </p>
                </div>

                <Show when={testMode() === "words" && !isZh()}>
                  <div class="field">
                    <span id="lbl-words" class="field__label">
                      words per run
                    </span>
                    <RadioGroup
                      name="words"
                      labelledBy="lbl-words"
                      options={WORD_OPTIONS}
                      value={wordCount()}
                      onChange={setWordCount}
                      orientation="row"
                    />
                  </div>
                </Show>

                <Show when={testMode() === "words" && isZh()}>
                  <div class="field">
                    <span id="lbl-zh-words" class="field__label">
                      {s().charsPerRun}
                    </span>
                    <RadioGroup
                      name="zhWords"
                      labelledBy="lbl-zh-words"
                      options={ZH_WORD_OPTIONS}
                      value={zhWordCount()}
                      onChange={setZhWordCount}
                      orientation="row"
                    />
                  </div>
                </Show>

                <Show when={testMode() === "time"}>
                  <div class="field">
                    <span id="lbl-time" class="field__label">
                      {s().duration}
                    </span>
                    <RadioGroup
                      name="time"
                      labelledBy="lbl-time"
                      options={TIME_OPTIONS}
                      value={testDuration()}
                      onChange={setTestDuration}
                      orientation="row"
                    />
                  </div>
                </Show>

                <label class="field__checkbox">
                  <input
                    type="checkbox"
                    checked={stopOnError()}
                    onChange={(event) => setStopOnError(event.currentTarget.checked)}
                  />
                  <span>
                    {isZh()
                      ? "错字停顿（必须纠正错字后才能继续）"
                      : "stop on error (must fix a typo before moving on)"}
                  </span>
                </label>

                <label class="field__checkbox">
                  <input
                    type="checkbox"
                    checked={noBackspace()}
                    onChange={(event) => setNoBackspace(event.currentTarget.checked)}
                  />
                  <span>
                    {isZh()
                      ? "信心模式（禁用退格键，落键无悔）"
                      : "confidence mode (backspace disabled — commit each keystroke)"}
                  </span>
                </label>

                <div class="field">
                  <span id="lbl-passage-length" class="field__label">
                    {s().passageLength}
                  </span>
                  <RadioGroup
                    name="passageLength"
                    labelledBy="lbl-passage-length"
                    options={
                      isZh()
                        ? [
                            { value: "any" as PassageLength, label: s().lengthAny },
                            { value: "short" as PassageLength, label: s().lengthShort },
                            { value: "medium" as PassageLength, label: s().lengthMedium },
                            { value: "long" as PassageLength, label: s().lengthLong },
                          ]
                        : PASSAGE_LENGTH_OPTIONS
                    }
                    value={passageLength()}
                    onChange={setPassageLength}
                    orientation="row"
                  />
                  <p class="field__hint">
                    {isZh()
                      ? "影响散文、名言与我的语料库的抽选篇幅；“不限”按每次字数匹配。"
                      : "affects quote / library text picks. short ≈ a tweet, long ≈ several paragraphs. any = match word count."}
                  </p>
                </div>
              </fieldset>

              <Show
                when={isZh()}
                fallback={
                  <fieldset class="subsection" aria-labelledby="sub-alphabet">
                    <h3 id="sub-alphabet" class="label">
                      alphabet
                    </h3>
                    <div class="field-group">
                      <label class="field__checkbox">
                        <input
                          type="checkbox"
                          checked={includeNumbers()}
                          onChange={(event) => setIncludeNumbers(event.currentTarget.checked)}
                        />
                        <span>include numbers in the adaptive alphabet</span>
                      </label>
                      <label class="field__checkbox">
                        <input
                          type="checkbox"
                          checked={includePunctuation()}
                          onChange={(event) => setIncludePunctuation(event.currentTarget.checked)}
                        />
                        <span>include punctuation in the adaptive alphabet</span>
                      </label>
                      <p class="field__hint">
                        drill content (pseudo-words) honours these toggles; curated sources (quotes
                        / codes / mine) always pass through with their natural punctuation and
                        digits.
                      </p>
                    </div>
                  </fieldset>
                }
              >
                <fieldset class="subsection" aria-labelledby="sub-zh">
                  <h3 id="sub-zh" class="label">
                    中文练习选项
                  </h3>
                  <div class="field-group">
                    <label class="field__checkbox">
                      <input
                        type="checkbox"
                        checked={zhShowPinyin()}
                        onChange={(event) => setZhShowPinyin(event.currentTarget.checked)}
                      />
                      <span>{s().zhShowPinyin}</span>
                    </label>
                    <p class="field__hint">{s().zhShowPinyinHelp}</p>

                    <label class="field__checkbox">
                      <input
                        type="checkbox"
                        checked={zhIncludePunctuation()}
                        onChange={(event) => setZhIncludePunctuation(event.currentTarget.checked)}
                      />
                      <span>{s().zhPunctuation}</span>
                    </label>
                    <p class="field__hint">{s().zhPunctuationHelp}</p>

                    <label class="field__checkbox">
                      <input
                        type="checkbox"
                        checked={zhLenientPunctuation()}
                        onChange={(event) => setZhLenientPunctuation(event.currentTarget.checked)}
                      />
                      <span>{s().zhLenientPunctuation}</span>
                    </label>
                    <p class="field__hint">{s().zhLenientPunctuationHelp}</p>
                  </div>
                </fieldset>
              </Show>
            </section>
          </Show>

          <Show when={activeTab() === "appearance"}>
            <section aria-label="appearance">
              <div class="field">
                <span id="lbl-theme" class="field__label">
                  {isZh() ? "主题" : "theme"}
                </span>
                <RadioGroup
                  name="theme"
                  labelledBy="lbl-theme"
                  options={isZh() ? THEME_OPTIONS_ZH : THEME_OPTIONS}
                  value={props.theme}
                  onChange={props.onThemeChange}
                  orientation="row"
                />
              </div>

              <div class="field">
                <span id="lbl-layout" class="field__label">
                  {isZh() ? "键盘布局" : "keyboard layout"}
                </span>
                <RadioGroup
                  name="layout"
                  labelledBy="lbl-layout"
                  options={KEYBOARD_LAYOUT_OPTIONS}
                  value={props.keyboardLayout}
                  onChange={props.onKeyboardLayoutChange}
                  orientation="row"
                />
              </div>

              <div class="field">
                <span id="lbl-keymap" class="field__label">
                  {isZh() ? "键位映射" : "keymap"}
                </span>
                <RadioGroup
                  name="keymap"
                  labelledBy="lbl-keymap"
                  options={KEYMAP_OPTIONS}
                  value={props.keymap}
                  onChange={props.onKeymapChange}
                  orientation="row"
                />
                <p class="field__hint">
                  {isZh() ? "仅影响屏幕键盘视觉展示，需与系统键位一致。" : "match your OS keyboard. visual only."}
                </p>
              </div>

              <div class="field">
                <label class="field__checkbox">
                  <input
                    type="checkbox"
                    checked={props.showWhitespace}
                    onChange={(event) => props.onShowWhitespaceChange(event.currentTarget.checked)}
                  />
                  <span>
                    {isZh()
                      ? "显示空白符标记（空格 · 制表符 → 换行 ↵）"
                      : "show whitespace markers (space · tab → newline ↵)"}
                  </span>
                </label>
              </div>
            </section>
          </Show>

          <Show when={activeTab() === "sound"}>
            <section aria-label="sound">
              <div class="field">
                <span id="lbl-sound-pack" class="field__label">
                  {isZh() ? "音效包" : "pack"}
                </span>
                <RadioGroup
                  name="sound-pack"
                  labelledBy="lbl-sound-pack"
                  options={isZh() ? SOUND_PACK_OPTIONS_ZH : SOUND_PACK_OPTIONS}
                  value={props.keySoundPack}
                  onChange={props.onKeySoundPackChange}
                  orientation="row"
                />
              </div>

              <div class="field">
                <label class="field__label" for="sound-volume">
                  {isZh() ? "音量" : "volume"}
                </label>
                <input
                  id="sound-volume"
                  class="field__range"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={props.keySoundVolume}
                  onInput={(event) =>
                    props.onKeySoundVolumeChange(event.currentTarget.valueAsNumber)
                  }
                />
                <p class="field__hint">{Math.round(props.keySoundVolume * 100)}%</p>
              </div>
            </section>
          </Show>

          <Show when={activeTab() === "data"}>
            <section aria-label="data">
              <p class="field__hint">
                {isZh()
                  ? "所有练习数据均保存在本地浏览器。可导出备份、导入恢复或重置清空。"
                  : "everything is local. export to back up, import to restore on a new browser, reset to start fresh."}
              </p>
              <div class="actions">
                <button type="button" class="btn" onClick={() => props.onExport()}>
                  {isZh() ? "导出" : "export"}
                </button>
                <label class="btn" for="settings-import-file">
                  {isZh() ? "导入" : "import"}
                </label>
                <input
                  id="settings-import-file"
                  class="sr-only"
                  type="file"
                  accept=".json,application/json"
                  onChange={onImportChange}
                />
                <button type="button" class="btn" onClick={askReset}>
                  {isZh() ? "重置" : "reset"}
                </button>
              </div>
            </section>
          </Show>
        </div>
      </div>
    </div>
  );
}
