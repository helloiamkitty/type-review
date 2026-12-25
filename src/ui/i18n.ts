import type { Language } from "../engine/session";

export interface UiStrings {
  // Nav
  navPractice: string;
  navStats: string;
  navLibrary: string;
  navSettings: string;
  // Topbar
  speedUnit: string;
  modeAdaptive: string;
  modeBenchmark: string;
  // Practice
  sourceLabel: string;
  soundLabel: string;
  langLabel: string;
  tabRestartHint: string;
  showKeyboard: string;
  hideKeyboard: string;
  showPinyin: string;
  hidePinyin: string;
  customText: string;
  customTextPlaceholder: string;
  run: string;
  cancel: string;
  weakest: string;
  // Results
  achievementUnlocked: string;
  accuracy: string;
  raw: string;
  consistency: string;
  rawSpeedPerSecond: string;
  replay: string;
  play: string;
  stop: string;
  copyShareLink: string;
  copied: string;
  stillWeak: string;
  allAtTarget: string;
  next: string;
  settings: string;
  // Settings tabs
  tabPractice: string;
  tabAppearance: string;
  tabSound: string;
  tabData: string;
  // Settings labels
  practiceLang: string;
  mode: string;
  finishBy: string;
  wordsOption: string;
  charsOption: string;
  timeOption: string;
  wordsPerRun: string;
  charsPerRun: string;
  duration: string;
  passageLength: string;
  lengthAny: string;
  lengthShort: string;
  lengthMedium: string;
  lengthLong: string;
  zhPunctuation: string;
  zhPunctuationHelp: string;
  zhLenientPunctuation: string;
  zhLenientPunctuationHelp: string;
  zhShowPinyin: string;
  zhShowPinyinHelp: string;
  stopOnError: string;
  noBackspace: string;
  // Library
  libraryTitle: string;
  libraryEmpty: string;
  libraryAdd: string;
  libraryUpload: string;
  libraryTitlePlaceholder: string;
  libraryTextPlaceholder: string;
  libraryDelete: string;
  // Stats
  yourStats: string;
  sessionsUnit: string;
  minTypingUnit: string;
  bestSpeed: string;
  avgSpeed: string;
  totalSessions: string;
  slowCharsZh: string;
  noMissedChars: string;
  recentSessions: string;
  sourceBreakdown: string;
  last60Days: string;
  speedTrend: string;
  otherChannel: string;
}

const EN: UiStrings = {
  navPractice: "practice",
  navStats: "stats",
  navLibrary: "library",
  navSettings: "settings",
  speedUnit: "wpm",
  modeAdaptive: "adaptive",
  modeBenchmark: "benchmark",
  sourceLabel: "source",
  soundLabel: "sound",
  langLabel: "lang",
  tabRestartHint: "start with fresh text",
  showKeyboard: "show keyboard",
  hideKeyboard: "hide keyboard",
  showPinyin: "show pinyin",
  hidePinyin: "hide pinyin",
  customText: "custom text",
  customTextPlaceholder: "paste any text — runs once, not saved",
  run: "run",
  cancel: "cancel",
  weakest: "weakest",
  achievementUnlocked: "achievement unlocked",
  accuracy: "accuracy",
  raw: "raw",
  consistency: "consistency",
  rawSpeedPerSecond: "raw wpm per second",
  replay: "replay",
  play: "play",
  stop: "stop",
  copyShareLink: "copy share link",
  copied: "copied!",
  stillWeak: "still weak",
  allAtTarget: "every active key is at target — nice.",
  next: "next",
  settings: "settings",
  tabPractice: "practice",
  tabAppearance: "appearance",
  tabSound: "sound",
  tabData: "data",
  practiceLang: "practice language",
  mode: "mode",
  finishBy: "finish by",
  wordsOption: "words",
  charsOption: "chars",
  timeOption: "time",
  wordsPerRun: "words per run",
  charsPerRun: "characters per run",
  duration: "duration",
  passageLength: "passage length",
  lengthAny: "any",
  lengthShort: "short",
  lengthMedium: "medium",
  lengthLong: "long",
  zhPunctuation: "include Chinese punctuation",
  zhPunctuationHelp: "Keep commas, periods, and quotes in Chinese passages.",
  zhLenientPunctuation: "lenient punctuation matching",
  zhLenientPunctuationHelp:
    "Accept half-width ASCII punctuation (e.g. , .) for full-width Chinese marks (， 。).",
  zhShowPinyin: "show pinyin above characters",
  zhShowPinyinHelp: "Display tone-marked pinyin annotations above Chinese characters.",
  stopOnError: "stop on error",
  noBackspace: "no backspace",
  libraryTitle: "library",
  libraryEmpty: "no passages yet — paste text or upload a .txt / .md file.",
  libraryAdd: "add passage",
  libraryUpload: "upload .txt / .md",
  libraryTitlePlaceholder: "title (optional)",
  libraryTextPlaceholder: "paste text to save in your local library",
  libraryDelete: "delete",
  yourStats: "your stats",
  sessionsUnit: "sessions",
  minTypingUnit: "min typing",
  bestSpeed: "best wpm",
  avgSpeed: "avg wpm",
  totalSessions: "sessions",
  slowCharsZh: "most missed characters",
  noMissedChars: "no missed characters yet.",
  recentSessions: "recent sessions",
  sourceBreakdown: "by source",
  last60Days: "last 60 days",
  speedTrend: "speed trend",
  otherChannel: "other",
};

const ZH: UiStrings = {
  navPractice: "练习",
  navStats: "统计",
  navLibrary: "语料库",
  navSettings: "设置",
  speedUnit: "字/分",
  modeAdaptive: "自适应",
  modeBenchmark: "中文跟打",
  sourceLabel: "语料",
  soundLabel: "音效",
  langLabel: "语言",
  tabRestartHint: "换一段新文本",
  showKeyboard: "显示键盘",
  hideKeyboard: "隐藏键盘",
  showPinyin: "显示拼音",
  hidePinyin: "隐藏拼音",
  customText: "自定义文本",
  customTextPlaceholder: "粘贴任意中文或英文段落 — 单次练习，不保存",
  run: "开始练习",
  cancel: "取消",
  weakest: "薄弱键",
  achievementUnlocked: "解锁成就",
  accuracy: "准确率",
  raw: "原始字速",
  consistency: "稳定性",
  rawSpeedPerSecond: "每秒字速曲线（字/分）",
  replay: "回放",
  play: "播放",
  stop: "停止",
  copyShareLink: "复制分享链接",
  copied: "已复制！",
  stillWeak: "待加强",
  allAtTarget: "所有激活键位均已达标。",
  next: "下一篇",
  settings: "设置",
  tabPractice: "练习",
  tabAppearance: "外观",
  tabSound: "音效",
  tabData: "数据",
  practiceLang: "练习语言",
  mode: "模式",
  finishBy: "结束方式",
  wordsOption: "按词数",
  charsOption: "按字数",
  timeOption: "按时间",
  wordsPerRun: "每次词数",
  charsPerRun: "每次字数",
  duration: "计时时长",
  passageLength: "篇幅偏好",
  lengthAny: "不限",
  lengthShort: "短篇",
  lengthMedium: "中篇",
  lengthLong: "长篇",
  zhPunctuation: "包含中文标点",
  zhPunctuationHelp: "保留文章中的全角中文标点；关闭后仅练习纯汉字。",
  zhLenientPunctuation: "中英文标点容错",
  zhLenientPunctuationHelp:
    "开启后，半角英文标点（如 , . ? !）也可匹配对应的全角中文标点（，。？！）。",
  zhShowPinyin: "汉字上方标注拼音",
  zhShowPinyinHelp: "在中文练习文本的每个汉字上方显示带声调的拼音注释。",
  stopOnError: "错字停顿",
  noBackspace: "禁用退格（信心模式）",
  libraryTitle: "我的语料库",
  libraryEmpty: "暂无自定义语料 — 可直接粘贴文章或上传 .txt / .md 文件。",
  libraryAdd: "添加到语料库",
  libraryUpload: "上传 .txt / .md",
  libraryTitlePlaceholder: "标题（可选）",
  libraryTextPlaceholder: "粘贴中文或英文文章，保存在本地浏览器中",
  libraryDelete: "删除",
  yourStats: "练习统计",
  sessionsUnit: "次练习",
  minTypingUnit: "分钟打字",
  bestSpeed: "最高字速",
  avgSpeed: "平均字速",
  totalSessions: "练习次数",
  slowCharsZh: "高频易错汉字",
  noMissedChars: "暂无错字记录，继续保持！",
  recentSessions: "最近练习",
  sourceBreakdown: "语料分布",
  last60Days: "近 60 天",
  speedTrend: "字速趋势",
  otherChannel: "其他",
};

export function uiStrings(lang: Language): UiStrings {
  return lang === "zh" ? ZH : EN;
}

const SOUND_PACK_ZH: Readonly<Record<string, string>> = {
  off: "静音",
  mechvibe: "机械轴",
  typewriter: "打字机",
  soft: "轻柔",
  thock: "闷响",
  clicky: "清脆",
  laptop: "轻薄本",
};

export function soundPackLabel(name: string, fallback: string, lang: Language): string {
  if (lang === "zh") {
    return SOUND_PACK_ZH[name] ?? fallback;
  }
  return fallback;
}
