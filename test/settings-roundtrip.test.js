/**
 * 设置往返判别测试：前端 Settings.exportable() 导出的每个字段，必须能在
 * 备份→恢复往返后活着回来。
 *
 * 背景（maxloop 2026-11-30 真缺陷）：
 * - renderer/js/settings.js:193-196 exportable() 导出 visionEnabled
 * - lib/backup.js:25-26 SETTINGS_KEYS 只有 visionModel，没有 visionEnabled
 * - renderer/js/settings.js:198-204 applyImported() 只写 DEFAULTS 里的键
 * 结果：用户勾了「图片裁剪增强」→ 备份 → 恢复，开关静默回默认（关闭），
 * 界面却显示「设置已一并还原」。这是"生产端给了、消费端读不到"的静默失效。
 *
 * 纪律：先在旧代码上跑红（baseline FAIL），修完跑绿（candidate PASS）。
 * 全程临时目录，不改项目数据、不发外部请求。
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => {
  if (cond) { pass++; console.log('  PASS | ' + name); }
  else { fail++; console.log('  FAIL | ' + name + (extra !== undefined ? ' | ' + String(extra).slice(0, 240) : '')); }
};
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rl-settings-'));
const { Store } = require(path.join(ROOT, 'lib/store.js'));
const backup = require(path.join(ROOT, 'lib/backup.js'));

console.log('=== 设置往返判别测试（前端 exportable ↔ 备份白名单 ↔ 恢复端）===');

// 口径1（静态契约）：从前端源码抽出 exportable() 实际导出的字段集。
// 不 mock、不硬编码——前端改字段而白名单没跟，这里必须红。
const settingsSrc = fs.readFileSync(path.join(ROOT, 'renderer/js/settings.js'), 'utf8');
const exportableMatch = settingsSrc.match(/exportable\(\)\s*\{[\s\S]*?return\s*\{([^}]*)\}/);
const exportedKeys = exportableMatch
  ? Array.from(exportableMatch[1].matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:/g)).map(m => m[1])
  : [];
ok('S1 能解析前端 exportable() 的字段集（判据有效性自检）', exportedKeys.length >= 6, exportedKeys.join(','));

// 白名单从行为反推：喂进全部候选字段，看备份包真正留下哪些。
const ALL_CANDIDATES = {};
exportedKeys.forEach(k => { ALL_CANDIDATES[k] = (k === 'visionEnabled') ? true : 'v-' + k; });
const d1 = tmp(), s1 = new Store(d1);
const packed = JSON.parse(backup.exportAll(s1, { settings: ALL_CANDIDATES }));
for (const k of exportedKeys) {
  ok('S2 备份包携带前端导出字段 ' + k,
    packed.settings && packed.settings[k] === ALL_CANDIDATES[k],
    'packed=' + JSON.stringify(packed.settings));
}

// 口径2（行为往返）：visionEnabled:true 备份→恢复后仍为 true。
const d2 = tmp(), s2 = new Store(d2);
const res = backup.importAll(s2, JSON.stringify(packed), { mode: 'replace' });
ok('S3 恢复结果回传 visionEnabled=true（不能静默丢）',
  !!res.settings && res.settings.visionEnabled === true,
  'res.settings=' + JSON.stringify(res.settings));

// 口径3（恢复端契约）：applyImported 写回的键必须覆盖前端导出的非敏感字段。
// DEFAULTS 决定 applyImported 认哪些键（settings.js:198-204 遍历 DEFAULTS）。
const defaultsMatch = settingsSrc.match(/const DEFAULTS\s*=\s*\{([^}]*)\}/);
const defaultKeys = defaultsMatch
  ? Array.from(defaultsMatch[1].matchAll(/([A-Za-z_][A-Za-z0-9_]*)\s*:/g)).map(m => m[1])
  : [];
for (const k of exportedKeys) {
  ok('S4 恢复端 DEFAULTS 覆盖导出字段 ' + k, defaultKeys.includes(k), 'DEFAULTS=' + defaultKeys.join(','));
}

console.log('\n结果： ' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
