/**
 * 资料题库 · 本地结构化解析（复习图书馆）
 *
 * 判据：题目来自已导入资料，不靠模型现编。
 * 支持真机上验证过的马原三卷格式：`**N. [单选]** 题干` + `- A. 选项` + `- **答案：C**`。
 * 答案速查段（`1C 2B ...`）不产生题目——它不匹配题号行锚点。
 */
import type { StudyMaterial } from "./types";

export type QuestionType = "single" | "multiple" | "judge";

export type BankQuestion = {
  id: string;
  stem: string;
  options: { key: string; text: string }[];
  answer: string;
  type: QuestionType;
  sourceTitle: string;
  section: string;
  number: number;
};

const QUESTION_LINE = /^\*\*\s*(\d+)\s*\.\s*\[(单选|多选|判断)\]\s*\*\*\s*(.+)$/;
const OPTION_LINE = /^-\s*([A-Z])\s*\.\s*(.+)$/;
const ANSWER_LINE = /^-\s*\*\*\s*答案\s*[:：]\s*([A-Z]+)\s*\*\*\s*$/;
const SECTION_LINE = /^#{1,6}\s*(自测试卷\s*\d+|第\s*\d+\s*[章节])/;
const SCORE_TAIL = /[（(](单选题|多选题|判断题)[,，]\s*[\d.]+\s*分\s*[)）]\s*$/;

function typeOf(label: string): QuestionType {
  return label === "多选" ? "multiple" : label === "判断" ? "judge" : "single";
}

export function parseQuestionBank(raw: string, sourceTitle = ""): BankQuestion[] {
  if (!raw) return [];
  const out: BankQuestion[] = [];
  let section = "";
  let current: BankQuestion | null = null;

  const flush = () => {
    if (current && current.options.length >= 2 && current.answer) out.push(current);
    current = null;
  };

  for (const line of raw.split(/\r?\n/)) {
    const text = line.trim();
    if (!text) continue;

    const sectionMatch = text.match(SECTION_LINE);
    if (sectionMatch) {
      flush();
      section = sectionMatch[1].replace(/\s+/g, "");
      continue;
    }

    const questionMatch = text.match(QUESTION_LINE);
    if (questionMatch) {
      flush();
      current = {
        id: `${sourceTitle || "material"}#${section || "section"}#${questionMatch[1]}`,
        stem: questionMatch[3].replace(SCORE_TAIL, "").trim(),
        options: [],
        answer: "",
        type: typeOf(questionMatch[2]),
        sourceTitle,
        section,
        number: Number(questionMatch[1]),
      };
      continue;
    }

    if (!current) continue;

    const answerMatch = text.match(ANSWER_LINE);
    if (answerMatch) {
      current.answer = answerMatch[1].toUpperCase();
      continue;
    }

    const optionMatch = text.match(OPTION_LINE);
    if (optionMatch) {
      current.options.push({ key: optionMatch[1].toUpperCase(), text: optionMatch[2].trim() });
      continue;
    }

    // 题干续行（马原卷子有换行题干），不新建题；答案速查行不会被收进来。
    if (!/^\*\*/.test(text)) current.stem += ` ${text}`;
  }
  flush();
  return out;
}

export function questionBankFromMaterials(materials: Pick<StudyMaterial, "title" | "content">[]): BankQuestion[] {
  return materials.flatMap((material) => parseQuestionBank(material.content || "", material.title || ""));
}

/**
 * 按知识点的资料出处精确取题。
 * 真机依据：AI 拆出的模块带 `source_section`，如「自测试卷1 单选10、13，判断64-67」。
 * 先从卷号+题号精确定位，再退到关键词匹配；绝不因为取不到题就编题。
 */
export function questionsForModule<T extends BankQuestion>(
  moduleSourceSection: string | undefined,
  moduleTitle: string,
  bank: T[],
  limit = 8
): T[] {
  const section = moduleSourceSection || "";
  const paper = section.match(/自测试卷\s*(\d+)/)?.[1] || "";
  const numbers = new Set(
    (section.match(/(?:单选|多选|判断)?\s*(\d+)\s*[、,，\-~至]\s*(\d+)/g) || [])
      .flatMap((range) => {
        const parts = range.match(/(\d+)\s*[、,，\-~至]\s*(\d+)/);
        if (!parts) return [];
        const start = Number(parts[1]);
        const end = Number(parts[2]);
        return end >= start && end - start <= 30 ? Array.from({ length: end - start + 1 }, (_, i) => start + i) : [];
      })
  );
  // 单个题号（「单选10」「第5题」「13」）也要收；卷号「自测试卷1」不会被题型前缀误匹配。
  for (const match of section.matchAll(/(?:单选|多选|判断)\s*(\d+)/g)) numbers.add(Number(match[1]));
  for (const match of section.matchAll(/(?:第\s*)?(\d+)\s*题/g)) numbers.add(Number(match[1]));

  if (paper || numbers.size) {
    const exact = bank.filter((q) => {
      const samePaper = !paper || q.section === `自测试卷${paper}`;
      return samePaper && (!numbers.size || numbers.has(q.number));
    });
    if (exact.length) return exact.slice(0, limit);
  }

  const terms = (moduleTitle || "").split(/[、，,；;\s]+/).filter((term) => term.length >= 2);
  const matched = terms.length
    ? bank.filter((q) => terms.some((term) => q.stem.includes(term)))
    : [];
  return matched.slice(0, limit);
}

/** 判分：单选/判断必须完全一致；多选按集合完全一致，顺序无关。 */
export function judgeAnswer(question: BankQuestion, picked: string[]): "correct" | "wrong" {
  const expected = [...question.answer].sort().join("");
  const actual = [...new Set(picked.map((key) => key.toUpperCase()))].sort().join("");
  return expected === actual ? "correct" : "wrong";
}
