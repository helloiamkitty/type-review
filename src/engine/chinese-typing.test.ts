import { describe, expect, it } from "vitest";
import { makePassage } from "./corpus/analyze";
import { generateZhWords } from "./corpus/zh-words";
import { mulberry32 } from "./rng";
import { createDefaultProfile, Session } from "./session";
import { TextInput } from "./typing";

describe("Chinese typing engine", () => {
  it("appendText commits multi-character IME phrases and distributes timestamps", () => {
    const ti = new TextInput("春眠不觉晓，处处闻啼鸟。");
    expect(ti.appendText("春眠不觉晓", 1000)).toBe("running");
    expect(ti.pos).toBe(5);
    expect(ti.count("correct")).toBe(5);
    expect(ti.count("incorrect")).toBe(0);

    // Second phrase committed 2000ms later across 7 chars
    expect(ti.appendText("，处处闻啼鸟。", 3000)).toBe("completed");
    expect(ti.completed).toBe(true);
    expect(ti.elapsedMs).toBeCloseTo(2000, 1);
    expect(ti.steps).toHaveLength(12);
  });

  it("lenientPunctuation matches half-width ASCII punctuation to full-width Chinese marks", () => {
    const ti = new TextInput("你好，世界！", { lenientPunctuation: true });
    expect(ti.appendText("你好,世界!", 1000)).toBe("completed");
    expect(ti.count("correct")).toBe(6);
    expect(ti.count("incorrect")).toBe(0);
  });

  it("strict punctuation rejects half-width ASCII marks when lenientPunctuation is false", () => {
    const ti = new TextInput("你好，世界！", { lenientPunctuation: false });
    ti.appendText("你好,世界!", 1000);
    expect(ti.count("correct")).toBe(4);
    expect(ti.count("incorrect")).toBe(2);
  });

  it("stopOnError halts a multi-char IME batch at the first mistyped character", () => {
    const ti = new TextInput("春眠不觉晓", { stopOnError: true });
    expect(ti.appendText("春明不觉晓", 1000)).toBe("running");
    expect(ti.pos).toBe(1);
    expect(ti.snapshot().statuses[0]).toBe("correct");
    expect(ti.snapshot().statuses[1]).toBe("incorrect");
    expect(ti.snapshot().statuses[2]).toBe("untyped");
  });

  it("generateZhWords deterministically produces requested character counts", () => {
    const p1 = generateZhWords({ charCount: 60, rng: mulberry32(42), includePunctuation: true });
    const p2 = generateZhWords({ charCount: 60, rng: mulberry32(42), includePunctuation: true });
    expect(p1.text).toBe(p2.text);
    expect(p1.text.length).toBeGreaterThanOrEqual(60);
    expect(p1.text).toMatch(/[，。]/);

    const noPunct = generateZhWords({
      charCount: 40,
      rng: mulberry32(42),
      includePunctuation: false,
    });
    expect(noPunct.text).not.toMatch(/[，。]/);
  });

  it("Session in Chinese mode scores in CPM (字/分) and records lang='zh' without polluting English adaptive stats", () => {
    const profile = createDefaultProfile();
    profile.settings.language = "zh";
    profile.settings.zhWordCount = 10;
    profile.settings.zhLenientPunctuation = true;

    const session = new Session(profile, {
      benchmarkSource: () => makePassage("zh-test-1", "床前明月光，疑是地上霜。"),
      now: () => 1700000000000,
    });

    expect(session.snapshot().lang).toBe("zh");
    // 12 chars over 6000ms = 120 字/分
    session.inputText("床前明月光,", 0);
    const fb = session.inputText("疑是地上霜.", 6000);
    expect(fb).toBe("completed");

    expect(profile.results).toHaveLength(1);
    const run = profile.results[0];
    expect(run?.lang).toBe("zh");
    expect(run?.metrics.netWpm).toBe(120);
    expect(run?.metrics.accuracy).toBe(100);

    // Switching back to English adaptive should not throw or be polluted by Chinese bigrams
    session.updateSettings({
      ...profile.settings,
      language: "en",
      mode: "adaptive",
    });
    expect(session.snapshot().lang).toBe("en");
    expect(session.snapshot().plan).not.toBeNull();
  });

  it("tracks actual typed mistake characters in snapshot.typedChars and clears on backspace/reset", () => {
    const ti = new TextInput("明月光");
    ti.appendText("名月", 1000);
    expect(ti.snapshot().typedChars).toEqual(["名", null, null]);

    // Backspace past '月' then past '明' clears the recorded mistake
    ti.backspace();
    ti.backspace();
    expect(ti.snapshot().typedChars).toEqual([null, null, null]);

    // stopOnError keeps the latest mistyped char at the stuck position
    const strict = new TextInput("the", { stopOnError: true });
    strict.appendChar("r", 1000);
    expect(strict.snapshot().typedChars).toEqual(["r", null, null]);
    strict.appendChar("t", 1200);
    expect(strict.snapshot().typedChars).toEqual([null, null, null]);
  });
});
