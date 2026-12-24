import { makePassage } from "./analyze";
import type { Passage } from "./types";

/**
 * Curated high-frequency Chinese words, phrases, and four-character idioms.
 * Used for the `zh-words` channel and as the deterministic fallback generator
 * for Chinese time-mode runs so fast typists never run out of text.
 */
export const ZH_COMMON_WORDS: readonly string[] = [
  "时间",
  "世界",
  "生活",
  "工作",
  "学习",
  "思考",
  "开始",
  "结束",
  "过程",
  "结果",
  "方法",
  "问题",
  "答案",
  "希望",
  "梦想",
  "未来",
  "过去",
  "现在",
  "自然",
  "风景",
  "阳光",
  "微风",
  "细雨",
  "星空",
  "大海",
  "山川",
  "森林",
  "河流",
  "四季",
  "春天",
  "夏天",
  "秋天",
  "冬天",
  "清晨",
  "黄昏",
  "夜晚",
  "安静",
  "温暖",
  "明亮",
  "温柔",
  "坚定",
  "从容",
  "坦然",
  "专注",
  "耐心",
  "勇气",
  "智慧",
  "善良",
  "真诚",
  "信任",
  "理解",
  "尊重",
  "包容",
  "感谢",
  "珍惜",
  "坚持",
  "努力",
  "成长",
  "进步",
  "变化",
  "选择",
  "决定",
  "行动",
  "习惯",
  "节奏",
  "平衡",
  "自由",
  "独立",
  "创造",
  "探索",
  "发现",
  "观察",
  "记录",
  "阅读",
  "写作",
  "表达",
  "交流",
  "倾听",
  "分享",
  "合作",
  "效率",
  "质量",
  "细节",
  "结构",
  "逻辑",
  "系统",
  "经验",
  "知识",
  "能力",
  "价值",
  "意义",
  "目标",
  "方向",
  "计划",
  "安排",
  "准备",
  "实践",
  "总结",
  "反思",
  "改进",
  "城市",
  "乡村",
  "街道",
  "书店",
  "咖啡",
  "茶香",
  "音乐",
  "电影",
  "艺术",
  "诗歌",
  "历史",
  "文化",
  "科学",
  "技术",
  "工具",
  "键盘",
  "文字",
  "语言",
  "记忆",
  "故事",
  "旅程",
  "远方",
  "故乡",
  "朋友",
  "家人",
  "陪伴",
  "快乐",
  "幸福",
  "平静",
  "满足",
  "豁达",
  "清醒",
  "热烈",
  "纯粹",
  "深沉",
  "辽阔",
  "悠远",
  "清澈",
  "璀璨",
  "斑斓",
  "循序渐进",
  "厚积薄发",
  "水滴石穿",
  "持之以恒",
  "脚踏实地",
  "行稳致远",
  "春风化雨",
  "润物无声",
  "海纳百川",
  "宁静致远",
  "淡泊明志",
  "知行合一",
  "学以致用",
  "温故知新",
  "融会贯通",
  "举一反三",
  "精益求精",
  "一丝不苟",
  "全神贯注",
  "心无旁骛",
  "从容不迫",
  "游刃有余",
  "水到渠成",
  "顺其自然",
  "柳暗花明",
  "云淡风轻",
  "晴空万里",
  "山高水长",
  "岁月静好",
  "来日方长",
  "不忘初心",
  "砥砺前行",
  "实事求是",
  "去伪存真",
  "化繁为简",
  "返璞归真",
  "独具匠心",
  "别出心裁",
  "豁然开朗",
  "茅塞顿开",
  "心旷神怡",
  "赏心悦目",
  "沁人心脾",
  "回味无穷",
  "相得益彰",
  "潜移默化",
  "耳濡目染",
  "日积月累",
  "聚沙成塔",
  "集腋成裘",
];

export interface ZhWordsOptions {
  /** Approximate target character count for the generated Chinese passage. */
  charCount: number;
  /** Pure RNG in [0, 1). Defaults to Math.random. */
  rng?: () => number;
  /** When true, inserts natural Chinese commas and periods between clauses. */
  includePunctuation?: boolean;
  /** Override word list for testing. */
  wordList?: readonly string[];
}

/**
 * Generates a deterministic Chinese high-frequency phrase passage of roughly
 * `charCount` characters. Used for the `zh-words` channel and as the universal
 * Chinese fallback generator (including time-mode runs).
 */
export function generateZhWords(options: ZhWordsOptions): Passage {
  const targetChars = Math.max(1, Math.round(options.charCount));
  const rng = options.rng ?? Math.random;
  const includePunctuation = options.includePunctuation ?? true;
  const list = options.wordList ?? ZH_COMMON_WORDS;

  const chunks: string[] = [];
  let len = 0;
  let wordsSincePunct = 0;
  let clausesSincePeriod = 0;
  let prevIndex = -1;

  while (len < targetChars) {
    let idx = Math.floor(rng() * list.length);
    if (list.length > 1 && idx === prevIndex) {
      idx = (idx + 1) % list.length;
    }
    prevIndex = idx;
    const word = list[idx] ?? "时间";
    chunks.push(word);
    len += word.length;
    wordsSincePunct++;

    if (includePunctuation && len < targetChars - 2 && wordsSincePunct >= 4) {
      clausesSincePeriod++;
      if (clausesSincePeriod >= 3) {
        chunks.push("。");
        clausesSincePeriod = 0;
      } else {
        chunks.push("，");
      }
      len += 1;
      wordsSincePunct = 0;
    }
  }

  if (includePunctuation && chunks.length > 0) {
    const last = chunks[chunks.length - 1];
    if (last === "，") {
      chunks[chunks.length - 1] = "。";
    } else if (last !== "。") {
      chunks.push("。");
    }
  }

  const text = chunks.join("");
  return makePassage(`zh-words:${text.slice(0, 32)}`, text);
}
