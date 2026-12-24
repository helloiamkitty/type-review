import { describe, expect, it } from "vitest";
import { mulberry32 } from "../../engine/rng";
import { createDefaultProfile } from "../../engine/session";
import { deserializeProfile, serializeProfile } from "../persistence";
import { containsChinese, sanitize, stripChinesePunctuation } from "./sanitize";
import { bundledZhPoetry, bundledZhProse, bundledZhQuotes, createZhWordsSource } from "./zh";

describe("Chinese corpus & persistence IO", () => {
  it("loads bundled Chinese prose, quotes, poetry, and words sources", () => {
    const rng = mulberry32(123);
    const prose = bundledZhProse.pick({ wantedChars: 100, rng });
    const quote = bundledZhQuotes.pick({ wantedChars: 60, rng });
    const poetry = bundledZhPoetry.pick({ wantedChars: 60, rng });
    const words = createZhWordsSource(rng).pick({ wantedChars: 60, rng });

    expect(prose?.text.length).toBeGreaterThan(20);
    expect(quote?.text.length).toBeGreaterThan(10);
    expect(poetry?.text.length).toBeGreaterThan(10);
    expect(words?.text.length).toBeGreaterThanOrEqual(60);
    expect(containsChinese(prose?.text ?? "")).toBe(true);
  });

  it("sanitize({ allowCjk: true }) keeps Chinese text and punctuation while stripping emoji", () => {
    const res = sanitize("春风十里，不如你！🌸\n\n第二段。", { allowCjk: true });
    expect(res.text).toBe("春风十里，不如你！\n\n第二段。");
    expect(res.droppedChars).toBe(1);
    expect(stripChinesePunctuation(res.text)).toBe("春风十里不如你\n\n第二段");
  });

  it("serializes and deserializes Chinese settings and RunResult.lang cleanly", () => {
    const profile = createDefaultProfile();
    profile.settings.language = "zh";
    profile.settings.zhWordCount = 100;
    profile.settings.zhShowPinyin = true;
    profile.results.push({
      index: 0,
      mode: "benchmark",
      lang: "zh",
      timestamp: 1700000000000,
      passageId: "zh-prose-001",
      text: "春眠不觉晓，处处闻啼鸟。",
      metrics: {
        netWpm: 95,
        rawWpm: 98,
        accuracy: 97,
        consistency: 85,
        wpmStdDev: 4.2,
        wpmSeries: [90, 100],
        correctChars: 11,
        incorrectChars: 1,
        durationMs: 7000,
      },
      histogram: new Map([["春眠", { hitCount: 1, missCount: 0, timeToType: 300 }]]),
    });

    const raw = serializeProfile(profile);
    const loaded = deserializeProfile(raw);
    expect(loaded.status).toBe("ok");
    if (loaded.status === "ok") {
      expect(loaded.profile.settings.language).toBe("zh");
      expect(loaded.profile.settings.zhWordCount).toBe(100);
      expect(loaded.profile.settings.zhShowPinyin).toBe(true);
      expect(loaded.profile.results[0]?.lang).toBe("zh");
    }
  });
});
