/**
 * 逐项解析 · 双反馈模式（复习图书馆 · 2026-12-11）
 *
 * 红线（用户原话）：
 * - 答题要知道「其他选项为什么不行」，不是只给一个答案；
 * - 答案默认遮住，答完可选「立即知道对错」或「整组答完再看」；
 * - 展开看全文，再点收起。
 *
 * 本模块只放纯函数与缓存，不碰 React/DOM，便于独立测试。
 * 解析文本来自 AI（/api/ai/explain），没解析出来就诚实留空，绝不编造。
 */

export type QuestionExplanation = {
  knowledge: string[];   // 知识点罗列（梳理层）
  answer: string;        // 答案梳理（结论+依据）
  options: Record<string, string>; // 逐选项辨析：key -> 为什么对/错
};

/** 从 AI 返回文本里提取解析 JSON。容忍 ```json 包裹、前后废话、以及截断（逐对象抢救）。 */
export function parseExplainResponse(raw: string): QuestionExplanation[] {
  const text = String(raw || "").trim();
  if (!text) return [];
  // 去掉 markdown 代码围栏
  const unfenced = text.replace(/```(?:json)?/gi, "").trim();

  const asArray = (v: unknown): QuestionExplanation[] =>
    Array.isArray(v) ? v.filter(isExplanation).map(normalizeExplanation) : [];

  // 1) 直接整段 JSON
  try {
    const j = JSON.parse(unfenced);
    if (Array.isArray(j)) return asArray(j);
    if (j && typeof j === "object" && "explanations" in j) return asArray((j as { explanations: unknown }).explanations);
    if (isExplanation(j)) return [normalizeExplanation(j)];
  } catch { /* 落到后面逐对象抢救 */ }

  // 2) 找第一个 [ ... ] 完整数组
  const start = unfenced.indexOf("[");
  if (start >= 0) {
    const end = findMatchingBracket(unfenced, start);
    if (end > start) {
      try { return asArray(JSON.parse(unfenced.slice(start, end + 1))); } catch { /* 继续抢救 */ }
    }
  }

  // 3) 截断 JSON：逐个 { ... } 抢救完整对象
  const out: QuestionExplanation[] = [];
  let depth = 0, objStart = -1, inStr = false, esc = false;
  for (let i = 0; i < unfenced.length; i++) {
    const c = unfenced[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === "{") { if (depth === 0) objStart = i; depth++; }
    else if (c === "}" && depth > 0) {
      depth--;
      if (depth === 0 && objStart >= 0) {
        try {
          const j = JSON.parse(unfenced.slice(objStart, i + 1));
          if (isExplanation(j)) out.push(normalizeExplanation(j));
        } catch { /* 跳过坏对象 */ }
      }
    }
  }
  return out;
}

function isExplanation(v: unknown): v is QuestionExplanation {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (typeof o.answer === "string" || typeof o.answerText === "string") && !!o.options;
}

function normalizeExplanation(v: unknown): QuestionExplanation {
  const o = v as Record<string, unknown>;
  const rawOptions = (o.options && typeof o.options === "object") ? o.options as Record<string, unknown> : {};
  const options: Record<string, string> = {};
  for (const [k, val] of Object.entries(rawOptions)) options[k.toUpperCase()] = String(val || "").trim();
  const knowledge = Array.isArray(o.knowledge)
    ? (o.knowledge as unknown[]).map((x) => String(x || "").trim()).filter(Boolean)
    : (typeof o.knowledge === "string" && o.knowledge ? [String(o.knowledge).trim()] : []);
  return {
    knowledge,
    answer: String(o.answer || o.answerText || "").trim(),
    options,
  };
}

function findMatchingBracket(s: string, start: number): number {
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === "[") depth++;
    else if (c === "]") { depth--; if (depth === 0) return i; }
  }
  return -1;
}

export type OptionReviewRow = { key: string; correct: boolean; why: string };

/** 逐选项辨析：把题干选项与 AI 解析对齐；没解析时 why 留空，不编造。 */
export function optionReviewList(
  q: { options: { key: string; text: string }[]; answer: string },
  exp?: QuestionExplanation
): OptionReviewRow[] {
  const expected = [...String(q.answer || "").toUpperCase().replace(/[^A-Z]/g, "")];
  return (q.options || []).map((opt) => {
    const key = String(opt.key || "").toUpperCase();
    return {
      key,
      correct: expected.includes(key),
      why: (exp?.options && exp.options[key]) || "",
    };
  });
}

export type AnswerLayer = { title: string; body: string; items: string[] };

/** 答案分层：答案梳理 → 逐选项辨析 → 知识点梳理。无解析层也保留标题（内容诚实留空）。 */
export function buildAnswerLayers(exp: QuestionExplanation): AnswerLayer[] {
  const layers: AnswerLayer[] = [
    { title: "答案梳理", body: exp.answer || "", items: [] },
    {
      title: "逐选项辨析",
      body: "",
      items: Object.entries(exp.options || {}).map(([k, v]) => `${k}：${v || "（资料未提供辨析）"}`),
    },
    { title: "知识点梳理", body: "", items: exp.knowledge || [] },
  ];
  return layers;
}

export type FeedbackMode = "instant" | "deferred";

/** 反馈模式：缺省 instant；只有显式 deferred 才开启延迟揭晓。 */
export function feedbackMode(store: { feedback?: string } | null): FeedbackMode {
  return store && store.feedback === "deferred" ? "deferred" : "instant";
}

/** 揭晓状态：instant 提交即揭；deferred 整组答完才揭。 */
export function revealState(ctx: {
  mode?: FeedbackMode;
  picked?: boolean;
  answered?: number;
  total?: number;
}): { reveal: boolean; canReveal: boolean } {
  const mode: FeedbackMode = ctx.mode === "deferred" ? "deferred" : "instant";
  const answered = Number(ctx.answered) || 0;
  const total = Number(ctx.total) || 0;
  const canReveal = mode === "deferred" && total > 0 && answered >= total;
  const reveal = mode === "instant" ? !!ctx.picked : canReveal;
  return { reveal, canReveal };
}

/* ---------- 解析缓存（按题 id，localStorage；SSR/测试无 window 时退化为内存） ---------- */

const EXPLAIN_KEY = "tiandao-explain:v1";
let memoryCache: Record<string, QuestionExplanation> = {};

function storage(): Pick<Storage, "getItem" | "setItem"> | null {
  if (typeof window === "undefined" || !window.localStorage) return null;
  return window.localStorage;
}

export function loadExplainCache(): Record<string, QuestionExplanation> {
  const s = storage();
  if (!s) return memoryCache;
  try {
    const raw = s.getItem(EXPLAIN_KEY);
    memoryCache = raw ? (JSON.parse(raw) || {}) : {};
  } catch { memoryCache = {}; }
  return memoryCache;
}

export function saveExplainCache(cache: Record<string, QuestionExplanation>): void {
  memoryCache = cache;
  const s = storage();
  if (!s) return;
  try { s.setItem(EXPLAIN_KEY, JSON.stringify(cache)); } catch { /* 隐私模式忽略 */ }
}

/** 合并新解析到缓存（只增不改已有，避免二次生成把写对的改成含糊版本）。 */
export function mergeExplainCache(
  prev: Record<string, QuestionExplanation>,
  next: Record<string, QuestionExplanation>
): Record<string, QuestionExplanation> {
  const out: Record<string, QuestionExplanation> = { ...prev };
  for (const [k, v] of Object.entries(next)) {
    if (!out[k] || !(out[k].options && Object.keys(out[k].options).length)) out[k] = v;
  }
  return out;
}
