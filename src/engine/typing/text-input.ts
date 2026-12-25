import type { CharStatus, Feedback, Step, TypingSnapshot } from "./types";

/**
 * Pause cap (ms): a gap larger than this between two keystrokes is treated as
 * an "away from the keyboard" pause and excluded from elapsed-time aggregates.
 * Without this, a tab freeze (lid closed, mobile background) or a quick
 * coffee break would inflate `elapsedMs` to hours and produce nonsensical WPM
 * numbers in the saved RunResult. The same value bounds the per-key timing
 * outlier filter in `histogramFromSteps`.
 */
export const PAUSE_CAP_MS = 12_000;

export interface TextInputOptions {
  /**
   * When true, a mistyped character does not advance the cursor — the user must
   * type the correct character to proceed. When false (default), the cursor
   * advances on every keystroke and mistakes are corrected with backspace.
   */
  stopOnError?: boolean;
  /**
   * When true, `backspace()` is a no-op. Trains commit-and-move
   * precision — mistakes can't be corrected mid-run (the
   * "confidence mode" preference on the Settings page).
   */
  noBackspace?: boolean;
  /**
   * When true, half-width ASCII punctuation matches the corresponding
   * full-width Chinese punctuation (e.g. `,` matches `，`, `.` matches `。`).
   */
  lenientPunctuation?: boolean;
}

const LENIENT_PUNCTUATION_MAP: Readonly<Record<string, readonly string[]>> = {
  "，": [","],
  "。": ["."],
  "！": ["!"],
  "？": ["?"],
  "；": [";"],
  "：": [":"],
  "（": ["("],
  "）": [")"],
  "“": ['"'],
  "”": ['"'],
  "‘": ["'"],
  "’": ["'"],
  "、": [",", "\\", "/"],
  "【": ["["],
  "】": ["]"],
  "《": ["<"],
  "》": [">"],
  ",": ["，"],
  ".": ["。"],
  "!": ["！"],
  "?": ["？"],
  ";": ["；"],
  ":": ["："],
  "(": ["（"],
  ")": ["）"],
};

function charsMatch(typed: string, expected: string, lenientPunctuation: boolean): boolean {
  if (typed === expected) {
    return true;
  }
  if (!lenientPunctuation) {
    return false;
  }
  const alts = LENIENT_PUNCTUATION_MAP[expected];
  return alts !== undefined && alts.includes(typed);
}

/**
 * The typing hot loop. Pure, DOM-free, framework-free: it consumes keystroke
 * events and tracks per-character state plus an append-only keystroke log.
 *
 * Supports both single-character Latin keystrokes and multi-character IME
 * commits (e.g. Chinese phrases).
 */
export class TextInput {
  readonly expected: string;
  private readonly stopOnError: boolean;
  private readonly noBackspace: boolean;
  private readonly lenientPunctuation: boolean;
  private readonly _statuses: CharStatus[];
  private readonly _typedChars: (string | null)[];
  private readonly _steps: Step[] = [];
  private _pos = 0;
  private _lastTimeStamp: number | null = null;
  /** Sum of capped inter-keystroke intervals — the "actively typing" duration. */
  private _activeMs = 0;

  constructor(expected: string, options: TextInputOptions = {}) {
    if (expected.length === 0) {
      throw new Error("TextInput requires non-empty expected text");
    }
    // The engine indexes by UTF-16 code unit. Surrogate-pair (non-BMP)
    // characters take two code units and would desync cursor position from
    // visible characters. Reject them at the boundary rather than let the
    // mismatch silently break alignment.
    if (/[\uD800-\uDFFF]/.test(expected)) {
      throw new Error("TextInput supports only Basic Multilingual Plane text (no surrogate pairs)");
    }
    this.expected = expected;
    this.stopOnError = options.stopOnError ?? false;
    this.noBackspace = options.noBackspace ?? false;
    this.lenientPunctuation = options.lenientPunctuation ?? false;
    this._statuses = new Array<CharStatus>(expected.length).fill("untyped");
    this._typedChars = new Array<string | null>(expected.length).fill(null);
    // Sanitize emits `\n\n` between paragraphs. They're not typeable from
    // a real keyboard via our input handler (Enter is reserved for "go
    // next run"), so we auto-advance the cursor past any `\n` runs the
    // expected text contains. Skip from the initial position too in
    // case the expected starts with one.
    this._skipNonTypeable();
  }

  /**
   * Advance the cursor past any non-typeable separator chars (currently
   * just `\n`). Called after every successful keystroke and at start.
   * Auto-skipped positions stay `"untyped"` — they generate no Step
   * entries, so per-key histograms and metrics aren't polluted by
   * paragraph-break "keystrokes" that never happened.
   */
  private _skipNonTypeable(): void {
    while (this._pos < this.expected.length && this.expected[this._pos] === "\n") {
      this._pos++;
    }
  }

  get pos(): number {
    return this._pos;
  }

  /** Append-only log of every committed keystroke. */
  get steps(): readonly Step[] {
    return this._steps;
  }

  get completed(): boolean {
    return this._pos >= this.expected.length;
  }

  /**
   * Milliseconds of *active* typing — the sum of inter-keystroke intervals,
   * each capped at `PAUSE_CAP_MS`. A tab freeze or coffee break of arbitrary
   * length contributes at most `PAUSE_CAP_MS` to this total; a saved
   * RunResult's `durationMs` cannot exceed the actual typing time by more
   * than ~12 s × number-of-pauses.
   */
  get elapsedMs(): number {
    return this._activeMs;
  }

  /** Count of positions currently in the given status. */
  count(status: CharStatus): number {
    let n = 0;
    for (const s of this._statuses) {
      if (s === status) {
        n++;
      }
    }
    return n;
  }

  snapshot(): TypingSnapshot {
    return {
      expected: this.expected,
      statuses: this._statuses.slice(),
      typedChars: this._typedChars.slice(),
      pos: this._pos,
      completed: this.completed,
    };
  }

  /** Commit one typed character. Returns whether the run is still running or completed. */
  appendChar(typed: string, timeStamp: number): Feedback {
    if (this.completed) {
      return "completed";
    }
    const expectedChar = this.expected[this._pos];
    if (expectedChar === undefined) {
      // Unreachable: guarded by `completed` above. Fail loud if the invariant breaks.
      throw new Error(`TextInput position ${this._pos} out of range`);
    }
    const typo = !charsMatch(typed, expectedChar, this.lenientPunctuation);
    const rawInterval = this._lastTimeStamp === null ? 0 : timeStamp - this._lastTimeStamp;
    // Negative intervals (clock skew, monotonicity break) are floored to 0.
    // Long pauses (tab freeze) are capped so a single gap can't drag the
    // active-typing aggregate into hours.
    const interval = Math.max(0, Math.min(rawInterval, PAUSE_CAP_MS));
    this._activeMs += interval;

    // `timeToType` in the Step log keeps the raw value so the per-key
    // outlier filter in `histogramFromSteps` can recognise and drop both
    // pause-induced and paste-induced timings independently.
    this._steps.push({
      position: this._pos,
      timeStamp,
      typed,
      expected: expectedChar,
      timeToType: rawInterval,
      typo,
    });
    this._lastTimeStamp = timeStamp;

    if (typo && this.stopOnError) {
      this._statuses[this._pos] = "incorrect";
      this._typedChars[this._pos] = typed;
      return "running";
    }

    this._statuses[this._pos] = typo ? "incorrect" : "correct";
    this._typedChars[this._pos] = typo ? typed : null;
    this._pos++;
    this._skipNonTypeable();
    return this.completed ? "completed" : "running";
  }

  /**
   * Commit a multi-character IME string (e.g. a Chinese phrase committed via
   * `compositionend`). Distributes elapsed time evenly across the committed
   * characters so per-second speed curves and consistency stay realistic.
   * Stops advancing early if `stopOnError` hits a mismatch or the passage ends.
   */
  appendText(text: string, timeStamp: number): Feedback {
    if (this.completed) {
      return "completed";
    }
    if (text.length === 0) {
      return "running";
    }
    // Iterate by code unit (BMP) — skip any stray surrogate halves.
    const chars: string[] = [];
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdfff) continue;
      chars.push(text[i] as string);
    }
    if (chars.length === 0) {
      return "running";
    }
    if (chars.length === 1) {
      return this.appendChar(chars[0] as string, timeStamp);
    }

    const prevTs = this._lastTimeStamp;
    const totalDelta = prevTs === null ? 0 : Math.max(0, timeStamp - prevTs);
    const distribute = prevTs !== null && totalDelta > 0 && totalDelta <= PAUSE_CAP_MS;

    let feedback: Feedback = "running";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i] as string;
      const charTs = distribute ? prevTs + (totalDelta * (i + 1)) / chars.length : timeStamp;
      const posBefore = this._pos;
      feedback = this.appendChar(ch, charTs);
      if (feedback === "completed") {
        return "completed";
      }
      // In stopOnError mode, halt the batch at the first mistyped character so
      // remaining characters of the phrase don't pile up against the same slot.
      if (this.stopOnError && this._pos === posBefore) {
        return "running";
      }
    }
    return feedback;
  }

  /**
   * Move the cursor back one position, clearing that position's status.
   * Skips back past any non-typeable separator chars (`\n`) too, so a
   * backspace at the start of a paragraph lands on the last typeable
   * char of the previous paragraph rather than on an invisible newline.
   * No-op at the start of the passage.
   */
  backspace(): void {
    if (this.noBackspace) {
      // Confidence mode — silently ignore.
      return;
    }
    if (this._pos === 0) {
      return;
    }
    this._pos--;
    while (this._pos > 0 && this.expected[this._pos] === "\n") {
      this._pos--;
    }
    this._statuses[this._pos] = "untyped";
    this._typedChars[this._pos] = null;
  }

  /** Restore the instance to its initial, untyped state. */
  reset(): void {
    this._statuses.fill("untyped");
    this._typedChars.fill(null);
    this._steps.length = 0;
    this._pos = 0;
    this._lastTimeStamp = null;
    this._activeMs = 0;
    this._skipNonTypeable();
  }
}
