import type { CorpusSource } from "../../engine/corpus";
import { generateZhWords, makeEntry } from "../../engine/corpus";
import rawZhPoetry from "./data/zh-poetry.json";
import rawZhProse from "./data/zh-prose.json";
import rawZhQuotes from "./data/zh-quotes.json";
import { createStaticSource, type RawStaticEntry } from "./static-source";

export const bundledZhQuotes: CorpusSource = createStaticSource(
  rawZhQuotes as readonly RawStaticEntry[],
  "zh-quote",
  { allowCjk: true },
);

export const bundledZhProse: CorpusSource = createStaticSource(
  rawZhProse as readonly RawStaticEntry[],
  "zh-prose",
  { allowCjk: true },
);

export const bundledZhPoetry: CorpusSource = createStaticSource(
  rawZhPoetry as readonly RawStaticEntry[],
  "zh-poetry",
  { allowCjk: true },
);

/**
 * Wraps the high-frequency Chinese words/idioms generator as a `CorpusSource`.
 * Always succeeds, making it the universal fallback for Chinese auto mode.
 */
export function createZhWordsSource(rng: () => number): CorpusSource {
  return {
    pick(ctx) {
      const passage = generateZhWords({
        charCount: Math.max(15, Math.round(ctx.wantedChars)),
        rng,
        includePunctuation: true,
      });
      return makeEntry(passage.id, "zh-words", passage.text);
    },
  };
}
