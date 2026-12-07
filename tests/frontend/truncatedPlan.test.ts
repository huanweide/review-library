import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCompleteJsonObjects, parseModulesFromPlan } from '../../src/utils.ts';

// 真机证据：马原三卷 33378 字符，两个片段的 JSON 数组都被 max_tokens 截断，
// 结尾没有 "]"（part1 停在"未来社会"，part2 停在"公民"）。
const truncated = `长资料已分块处理：本次处理 2 个资料片段。

资料片段 1 抽取结果
[
  {
    "title": "马克思主义的鲜明特征与当代价值",
    "estimated_minutes": 40,
    "difficulty": "低",
    "importance_rank": 1,
    "exam_points": "实践性、科学性、人民性、发展性；典型题型：名言判断特征。",
    "evidence": "哲学家们只是用不同的方式解释世界，而问题在于改变世界。答案C实践性。"
  },
  {
    "title": "被截断的第二个模块",
    "exam_points": "写到一半就"

资料片段 2 抽取结果
[
  {
    "title": "资本主义所有制的质变",
    "estimated_minutes": 35,
    "difficulty": "中",
    "importance_rank": 2,
    "exam_points": "国家资本所有制；职工参与决策、终身雇佣、职工持股。",
    "evidence": "自测卷2多选题明确列出激励制度三项。"
  },
  {
    "title": "另一个被截断的模块",
    "exam_points": "写到一半就"
`;

test('complete JSON objects are rescued even when the array has no closing bracket', () => {
  const objects = getCompleteJsonObjects(truncated);
  assert.equal(objects.length, 2);
  assert.match(objects[0], /马克思主义的鲜明特征/);
  assert.match(objects[1], /资本主义所有制的质变/);
});

test('truncated multi-chunk plan still yields the complete modules', () => {
  const modules = parseModulesFromPlan(truncated, 'p1', 'n1', 0, () => 'm');
  assert.equal(modules.length, 2);
  assert.deepEqual(modules.map((m) => m.title), ['马克思主义的鲜明特征与当代价值', '资本主义所有制的质变']);
  assert.equal(modules[0].estimated_minutes, 40);
  assert.match(modules[0].evidence || '', /改变世界/);
  assert.equal(modules[1].difficulty, 'medium');
});

test('complete arrays keep working and never duplicate rescued objects', () => {
  const complete = '[{"title":"勾股定理","exam_points":"有依据","evidence":"原文"}]';
  const modules = parseModulesFromPlan(complete, 'p1', 'n1', 0, () => 'm');
  assert.equal(modules.length, 1);
  assert.equal(modules[0].title, '勾股定理');
});

test('practice instructions are rejected as module titles', async () => {
  const { isGenericModuleTitle } = await import('../../src/utils.ts');
  assert.equal(isGenericModuleTitle('做多选题55、57。'), true);
  assert.equal(isGenericModuleTitle('整理名言—特征对应表'), true);
  // 真知识点不能被误杀
  assert.equal(isGenericModuleTitle('真理的客观性、绝对性与相对性'), false);
  assert.equal(isGenericModuleTitle('资本主义所有制的质变'), false);
});
