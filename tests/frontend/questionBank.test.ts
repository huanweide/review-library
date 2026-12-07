import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { judgeAnswer, parseQuestionBank, questionsForModule } from '../../src/questionBank.ts';

const fixture = `# 马原 自测卷1-3 答案速查

## 自测试卷1（72 题）

**单选（1–35）**：1C 2B 3A

## 自测试卷1

**1. [单选]** 俄国杰出的生理学家巴甫洛夫有一句名言：“实验上的失败，可能成为发现的开端。”（单选题, 1.0 分）
- A. 成功是普遍的，失败是个别的
- B. 真理与谬误没有原则的界限
- C. 成功与失败在一定条件下可以相互转化
- D. 意识能动性的实现可以超越时代实践水平的限制
- **答案：C**

**54. [多选]** 列宁指出阶级斗争理论是线索。（多选题, 2.2 分）
- A. 把阶级斗争扩大化
- B. 全面、动态地分析阶级状况
- C. 准确把握各阶级之间的关系
- **答案：BCD**

**71. [判断]** 在自然经济占主导的时期，实践不具有社会性。（判断题, 1.0分）
- A. 对
- B. 错
- **答案：B**

**72. [判断]** 人工智能是人的意识能动性的一种特殊表现。
- A. 对
- B. 错
- **答案：A**
`;

test('parses real question format without turning answer keys into questions', () => {
  const qs = parseQuestionBank(fixture, '马原卷子.md');
  assert.equal(qs.length, 4);
  assert.equal(qs[0].type, 'single');
  assert.equal(qs[0].answer, 'C');
  assert.equal(qs[0].options.length, 4);
  assert.equal(qs[0].section, '自测试卷1');
  assert.equal(qs[1].type, 'multiple');
  assert.equal(qs[1].answer, 'BCD');
  assert.equal(qs[2].type, 'judge');
  assert.match(qs[0].stem, /巴甫洛夫/);
  assert.doesNotMatch(qs[0].stem, /答案速查/);
});

test('judge single multiple and boolean answers', () => {
  const [single, multiple, judge] = parseQuestionBank(fixture);
  assert.equal(judgeAnswer(single, ['C']), 'correct');
  assert.equal(judgeAnswer(single, ['B']), 'wrong');
  assert.equal(judgeAnswer(multiple, ['B', 'C', 'D']), 'correct');
  assert.equal(judgeAnswer(multiple, ['B', 'C']), 'wrong');
  assert.equal(judgeAnswer(judge, ['B']), 'correct');
});

test('module source_section maps back to exact paper questions', () => {
  const qs = parseQuestionBank(fixture, '马原卷子.md');
  assert.equal(questionsForModule('自测试卷1 单选1，判断71-72', '巴甫洛夫', qs).length, 3);
  assert.deepEqual(
    questionsForModule('自测试卷1 单选1，判断71-72', '巴甫洛夫', qs).map((q) => q.number),
    [1, 71, 72]
  );
  assert.equal(questionsForModule('', '阶级斗争理论', qs).length, 1);
  assert.equal(questionsForModule('自测试卷2 单选1', '无关标题', qs).length, 0);
});

test('real 216-question material parses every question', () => {
  const p = 'C:/Users/Administrator/Desktop/agent program/马原_自测卷1-3_答案速查.md';
  if (!fs.existsSync(p)) return; // 素材不在本机时跳过，不造假
  const qs = parseQuestionBank(fs.readFileSync(p, 'utf8'), '马原_自测卷1-3_答案速查.md');
  assert.equal(qs.length, 216);
  const types = qs.reduce<Record<string, number>>((acc, q) => {
    acc[q.type] = (acc[q.type] || 0) + 1;
    return acc;
  }, {});
  assert.deepEqual(types, { single: 105, multiple: 68, judge: 43 });
  assert.equal(qs.every((q) => q.options.length >= 2 && q.answer.length > 0), true);
});
