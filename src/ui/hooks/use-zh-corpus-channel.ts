import type { Accessor } from "solid-js";
import { createSignal } from "solid-js";
import type { ChannelName } from "../../io";
import { ZH_CHANNELS } from "../../io";

const STORAGE_KEY = "type-review:zh-corpus-channel";
const VALID = new Set<string>(ZH_CHANNELS.map((c) => c.name));
const DEFAULT_ZH_CHANNEL: ChannelName = "zh-prose";

function readStored(): ChannelName {
  try {
    if (typeof localStorage === "undefined") return DEFAULT_ZH_CHANNEL;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null && VALID.has(raw)) return raw as ChannelName;
    return DEFAULT_ZH_CHANNEL;
  } catch {
    return DEFAULT_ZH_CHANNEL;
  }
}

function write(value: ChannelName): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_KEY, value);
    }
  } catch {
    /* best effort */
  }
}

export interface ZhCorpusChannelControl {
  channel: Accessor<ChannelName>;
  setChannel: (next: ChannelName) => void;
}

/** Persisted Chinese corpus channel selection (`auto`, `zh-prose`, `zh-quote`, `zh-poetry`, `zh-words`, `user`). */
export function createZhCorpusChannel(): ZhCorpusChannelControl {
  const [channel, setSignal] = createSignal<ChannelName>(readStored());
  return {
    channel,
    setChannel: (next) => {
      setSignal(next);
      write(next);
    },
  };
}
