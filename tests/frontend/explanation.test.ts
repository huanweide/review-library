/**
 * 逐项解析 + 双反馈模式 守卫测试（2026-12-11）
 * 需求：①答题能知道其他选项为什么错 ②答案默认遮住、双模式 ③展开收起。
 * 先于实现编写，未实现时应 FAIL。
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  parseExplainResponse,
  optionReviewList,
  buildAnswerLayers,
  feedbackMode,
  revealState,
  type QuestionExplanation,
} from "../../src/explanation";

const sample: QuestionExplanation = {
  knowledge: ["高斯定理：穿过闭合面的电通量由面内净电荷决定"],
  answer: "A —— E 处处为零则通量为零，面内净电荷必为零",
  options: {
    A: "正确：通量为零推出净电荷为零",
    B: "错误：面内无电荷不代表面上 E 处处为零（外部电荷也会产生电场）",
    C: "错误：E 不为零也可能净通量为零，不能推出有电荷",
    D: "错误：面内有电荷但对称时面上 E 仍可能处处为零",
  },
};

test("parseExplainResponse：从 AI 文本里提取 JSON 解析", () => {
  const wrapped = `好的：\n\`\`\`json\n${JSON.stringify([sample])}\n\`\`\`\n以上。`;
  const parsed = parseExplainResponse(wrapped);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].options.B, sample.options.B);
});

test("parseExplainResponse：截断 JSON 逐对象抢救", () => {
  const a = JSON.stringify(sample);
  const b = JSON.stringify({ ...sample, answer: "B —— 另一题" });
  const truncated = "[" + a + "," + b.slice(0, 40);
  const parsed = parseExplainResponse(truncated);
  assert.ok(parsed.length >= 1, "至少救回第一个完整对象");
  assert.equal(parsed[0].answer, sample.answer);
});

test("parseExplainResponse：无解析返回空，不编造", () => {
  assert.deepEqual(parseExplainResponse("模型没返回结构化内容"), []);
});

test("optionReviewList：逐选项对/错与原因", () => {
  const q = {
    options: [
      { key: "A", text: "人民性" },
      { key: "B", text: "实践性" },
      { key: "C", text: "阶级性" },
      { key: "D", text: "科学性" },
    ],
    answer: "C",
  };
  const rows = optionReviewList(q, sample);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].correct, false);
  assert.match(rows[0].why, /正确/);
  assert.equal(rows[2].correct, true);
  assert.ok(rows[2].why.length > 0, "正确项也有原因说明");
});

test("optionReviewList：无解析时回退空原因，不崩不编造", () => {
  const q = { options: [{ key: "A", text: "对" }, { key: "B", text: "错" }], answer: "A" };
  const rows = optionReviewList(q, undefined);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].correct, true);
  assert.equal(rows[0].why, "");
});

test("buildAnswerLayers：答案梳理/逐选项辨析/知识点梳理分层", () => {
  const layers = buildAnswerLayers(sample);
  const titles = layers.map((l) => l.title);
  assert.ok(titles.some((t) => t.includes("答案")));
  assert.ok(titles.some((t) => t.includes("选项")));
  assert.ok(titles.some((t) => t.includes("知识点")));
});

test("feedbackMode：缺省 instant，deferred 可持久化", () => {
  assert.equal(feedbackMode({}), "instant");
  assert.equal(feedbackMode({ feedback: "deferred" }), "deferred");
  assert.equal(feedbackMode(null), "instant");
});

test("revealState：instant 提交即揭 / deferred 整组揭晓", () => {
  assert.equal(revealState({ mode: "instant", picked: true, answered: 1, total: 5 }).reveal, true);
  assert.equal(revealState({ mode: "deferred", picked: true, answered: 1, total: 5 }).reveal, false);
  assert.equal(revealState({ mode: "deferred", picked: true, answered: 5, total: 5 }).reveal, true);
});
