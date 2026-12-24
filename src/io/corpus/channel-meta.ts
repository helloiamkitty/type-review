/**
 * Single source of truth for corpus channels.
 *
 * Channel names, picker labels, and id-prefix classifiers were
 * previously spread across composite.ts (the `ChannelName` type),
 * use-corpus-channel.ts (VALID list + MIGRATION map),
 * PracticeStage.tsx (SOURCE_OPTIONS), Stats.tsx (CHANNEL_LABELS), and
 * aggregations.ts (channelOf). Adding or renaming a channel meant
 * touching all five files in lockstep — a real drift risk flagged by
 * the 2026-05-16 audit. This module owns the canonical list; everything
 * else derives from it.
 */

export interface ChannelMeta {
  /** Internal channel id; the union of these is `ChannelName`. */
  readonly name: string;
  /** Label shown to the user (source picker, stats panels). */
  readonly label: string;
  /** Chinese label shown when UI is in Chinese mode. */
  readonly labelZh: string;
  /**
   * Passage-id prefix used to classify a historical `RunResult` back
   * to this channel. `null` for `auto` (a composite strategy, not a
   * real source — no passage is ever tagged "auto:"). The prefix
   * matters because run history is stored per-passageId, so the Stats
   * page reconstructs the source channel from the id at display time.
   */
  readonly idPrefix: string | null;
}

export const CHANNELS = [
  { name: "auto", label: "auto", labelZh: "自动", idPrefix: null },
  { name: "quote", label: "quotes", labelZh: "名言", idPrefix: "q-" },
  { name: "code", label: "codes", labelZh: "代码", idPrefix: "code-" },
  { name: "user", label: "mine", labelZh: "我的", idPrefix: "u-" },
  { name: "difficult", label: "difficult", labelZh: "难点", idPrefix: "difficult:" },
  { name: "drills", label: "drills", labelZh: "练习", idPrefix: "pseudo:" },
  { name: "zh-prose", label: "prose", labelZh: "散文", idPrefix: "zh-prose-" },
  { name: "zh-quote", label: "zh quotes", labelZh: "名言", idPrefix: "zh-q-" },
  { name: "zh-poetry", label: "poetry", labelZh: "诗词", idPrefix: "zh-poetry-" },
  { name: "zh-words", label: "phrases", labelZh: "词组", idPrefix: "zh-words:" },
] as const satisfies ReadonlyArray<ChannelMeta>;

export type ChannelName = (typeof CHANNELS)[number]["name"];

export type TypedChannelMeta = (typeof CHANNELS)[number];

export const CHANNEL_NAMES: readonly ChannelName[] = CHANNELS.map((c) => c.name);

export const EN_CHANNELS: readonly TypedChannelMeta[] = CHANNELS.filter(
  (c) => !c.name.startsWith("zh-"),
);

export const ZH_CHANNELS: readonly TypedChannelMeta[] = [
  CHANNELS[0], // auto
  CHANNELS[6], // zh-prose
  CHANNELS[7], // zh-quote
  CHANNELS[8], // zh-poetry
  CHANNELS[9], // zh-words
  CHANNELS[3], // user (mine)
];

export const CHANNEL_LABELS: Readonly<Record<ChannelName, string>> = Object.fromEntries(
  CHANNELS.map((c) => [c.name, c.label]),
) as Record<ChannelName, string>;

export const CHANNEL_LABELS_ZH: Readonly<Record<ChannelName, string>> = Object.fromEntries(
  CHANNELS.map((c) => [c.name, c.labelZh]),
) as Record<ChannelName, string>;

/**
 * Channel classification of a passage id. Returns `"unknown"` for ids
 * that don't match any registered prefix — generic benchmark-fallback
 * passages (`plain:...`) and legacy / hand-crafted ids land here. The
 * Stats source breakdown buckets them under "other".
 */
export function classifyPassageId(id: string): ChannelName | "unknown" {
  for (const ch of CHANNELS) {
    if (ch.idPrefix !== null && id.startsWith(ch.idPrefix)) return ch.name;
  }
  return "unknown";
}
