#!/usr/bin/env node
// study-import.mjs —— 把 PDF / office / 文本资料导入 review-library，
// 同时铺出 study-buddy 的课程目录（课程资料 / 草稿 / manifest.json）。
//
// 设计判据（为什么不直接用上游 ocr_cli.py）：
//   上游默认走百度 Paddle / SoMark OXR / MinerU，全部要 API key；
//   本仓 core/extract.js 用 pdf-parse 本地解析，零 key、带 [[PAGE:N]] 真页码锚点。
//   所以集成版把「抽文本」这一步换成本地实现，OCR 只在扫描件时才需要。
//
// 用法：
//   node scripts/study-import.mjs "C:/path/to/作业.pdf" --course "大学物理B-2"
//   node scripts/study-import.mjs "C:/path/to/资料目录" --course "大学物理B-2"
//   node scripts/study-import.mjs "C:/path/to/a.pdf" --course "X" --no-study
//
// 退出码：0 成功 / 1 参数错 / 2 全部文件失败 / 3 部分失败

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

const { Core } = require(path.join(ROOT, 'core'));
const extract = require(path.join(ROOT, 'core/extract.js'));

// 图书馆根目录：环境变量优先（用户真实库常在工作区外），否则用仓库自带 library/
const DEFAULT_LIB = process.env.REVIEW_LIB || path.join(ROOT, 'library');
const TEXT_EXT = ['.pdf', '.docx', '.pptx', '.xlsx', '.txt', '.md', '.csv'];
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', 'dist', 'build']);

// ── 参数 ─────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const out = { target: null, course: null, lib: DEFAULT_LIB, study: true, dryRun: false };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--course') out.course = argv[++i];
    else if (a === '--lib') out.lib = argv[++i];
    else if (a === '--no-study') out.study = false;
    else if (a === '--dry-run') out.dryRun = true;
    else if (a === '-h' || a === '--help') out.help = true;
    else rest.push(a);
  }
  out.target = rest[0] || null;
  return out;
}

function help() {
  console.log(`
study-import —— 资料导入 review-library + 铺 study-buddy 课程目录

  node scripts/study-import.mjs <文件或目录> --course "<课程名>" [选项]

选项
  --course <名>   目标课程（不存在则新建）
  --lib <路径>    图书馆根目录（默认 <repo>/library）
  --no-study      只入库，不铺 study/ 目录
  --dry-run       只打印计划，不写盘
  -h, --help      本帮助

支持格式：${TEXT_EXT.join(' ')}
`);
}

// ── 工具 ─────────────────────────────────────────────────────────────
function collectFiles(target) {
  const st = fs.statSync(target);
  if (st.isFile()) return [target];
  const out = [];
  for (const name of fs.readdirSync(target)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = path.join(target, name);
    const s = fs.statSync(p);
    if (s.isDirectory()) out.push(...collectFiles(p));
    else if (TEXT_EXT.includes(path.extname(name).toLowerCase())) out.push(p);
  }
  return out;
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function safeName(s) {
  return String(s).replace(/[\\/:*?"<>|]/g, '_').trim();
}

function ensureDirs(base) {
  const dirs = ['原始资料', '课程资料', '草稿', '讲义'];
  for (const d of dirs) fs.mkdirSync(path.join(base, d), { recursive: true });
}

function readManifest(base) {
  const p = path.join(base, 'manifest.json');
  if (!fs.existsSync(p)) return { version: 1, items: [] };
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return { version: 1, items: [] };
  }
}

function writeManifest(base, m) {
  fs.writeFileSync(path.join(base, 'manifest.json'), JSON.stringify(m, null, 2), 'utf8');
}

// ── 主流程 ───────────────────────────────────────────────────────────
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.target || !args.course) {
    help();
    process.exit(args.help ? 0 : 1);
  }
  if (!fs.existsSync(args.target)) {
    console.error('目标不存在：' + args.target);
    process.exit(1);
  }

  const core = new Core(args.lib);
  const books = core.listBooks();
  let book = books.find((b) => b.title === args.course);
  if (!book) {
    if (args.dryRun) {
      console.log(`[dry-run] 将新建课程：${args.course}`);
      book = { id: '<new>', title: args.course };
    } else {
      book = core.createBook(args.course);
      console.log(`[新建课程] ${args.course} -> ${book.id}`);
    }
  } else {
    console.log(`[复用课程] ${args.course} -> ${book.id}`);
  }

  const bookDir = path.join(args.lib, 'books', book.id);
  const studyDir = path.join(bookDir, 'study');
  const manifest = args.study ? readManifest(studyDir) : null;
  let seq = manifest ? manifest.items.length : 0;

  const files = collectFiles(args.target);
  console.log(`[扫描] 待处理 ${files.length} 个文件`);

  // 铺 study 结构（入库路径与「已入库补铺」路径共用，避免两套写法漂移）
  function layStudy({ name, ext, fp, buf, hash, text }) {
    ensureDirs(studyDir);
    seq += 1;
    const nn = String(seq).padStart(2, '0');
    const base = `${nn}_${safeName(path.basename(name, ext))}`;

    // page anchor 转换：extractText 产出 [[PAGE:N]]，segmentText 转成 【P.N】
    // （直接数 【P. 会得 0，第一版就是这么错的，记在这里防回归）
    const segs = extract.segmentText(text, { name, ext });
    const pages = segs.length;
    const pagedText = pages ? segs.map((s) => s.anchor + '\n' + s.text).join('\n\n') : text;

    const corpus = path.join(studyDir, '课程资料', base + '.md');
    fs.writeFileSync(corpus, `# ${name}\n\n> 来源：${fp}\n> 抽取：local/pdf-parse（review-library core/extract.js）\n> 字数：${text.length}\n> 页数：${pages}\n\n${pagedText}\n`, 'utf8');

    const draft = path.join(studyDir, '草稿', base + '.组装稿.md');
    fs.writeFileSync(draft, [
      `# 组装稿 · ${name}`,
      '',
      '## 来源',
      `- 原始路径：${fp}`,
      '- 抽取方式：本地 pdf-parse / office 解析（零 API key）',
      `- 识别页数：${pages}`,
      `- 正文字数：${text.length}`,
      `- SHA256：${hash}`,
      '',
      '## 边界说明',
      pages === 0 ? '- 未识别到页锚点：可能是 DOCX/TXT，或 PDF 缺少分页信息。' : '- 页锚点格式为 【P.N】，与 pdf 实际页序一致。',
      ext === '.pdf' ? '- PDF 内嵌图片未抽取（core/images.js 只支持 pptx/docx），题图需另提。' : '',
      '',
      '## 正文',
      '',
      text,
    ].filter(Boolean).join('\n'), 'utf8');

    manifest.items.push({
      seq,
      name,
      ext,
      size: buf.length,
      sha256: hash,
      textChars: text.length,
      pages,
      corpus: path.relative(studyDir, corpus).replace(/\\/g, '/'),
      draft: path.relative(studyDir, draft).replace(/\\/g, '/'),
      status: 'imported',
      addedAt: new Date().toISOString(),
    });
    writeManifest(studyDir, manifest);
    return { base, pages };
  }

  const stats = { ok: 0, skipped: 0, failed: 0, noText: 0 };
  const report = [];

  for (const fp of files) {
    const name = path.basename(fp);
    const ext = path.extname(name).toLowerCase();
    let buf;
    try {
      buf = fs.readFileSync(fp);
    } catch (e) {
      stats.failed++;
      report.push({ name, status: 'read_failed', error: String(e.message || e) });
      continue;
    }
    const hash = sha256(buf);

    // 已入库判据：同书内已有同名同大小的文件（dry-run 无 book.id，跳过）
    const dup = args.dryRun ? null : ((core.getBook(book.id).files || []).find((f) => f.name === name && f.size === buf.length));
    if (dup) {
      stats.skipped++;
      report.push({ name, status: 'already_imported', fileId: dup.id, sha256: hash.slice(0, 12) });
      console.log(`  [跳过] ${name}（已入库）`);
      // 跳过 ≠ 完成：已入库但 study 还没铺时，用库里的文本补铺，
      // 否则「先 addFile 再装 skill」的存量资料永远进不了 study 流程。
      if (args.study && !args.dryRun) {
        const already = manifest.items.find((it) => it.sha256 === hash && it.status === 'imported');
        if (already) {
          console.log(`         study 已铺过（第 ${already.seq} 号），不重复`);
        } else {
          const stored = core.store.getFileText(book.id, dup.id) || '';
          if (!stored.trim()) {
            console.log('         库内文本为空，无法补铺（可能是扫描件）');
          } else {
            layStudy({ name, ext, fp, buf, hash, text: stored });
            console.log(`         已补铺 study 结构（第 ${seq} 号）`);
          }
        }
      }
      continue;
    }

    // 抽文本
    let text = '';
    try {
      text = (await extract.extractText(ext, buf)) || '';
    } catch (e) {
      stats.failed++;
      report.push({ name, status: 'extract_failed', error: String(e.message || e) });
      console.log(`  [失败] ${name} 抽取异常：${e.message || e}`);
      continue;
    }
    if (!text.trim()) {
      stats.noText++;
      report.push({ name, status: 'no_text', hint: '扫描件或纯图片 PDF：pdf-parse 无 OCR，需先用 PaddleOCR/Tesseract' });
      console.log(`  [无文本] ${name}（可能是扫描件，需要 OCR）`);
      continue;
    }

    if (args.dryRun) {
      console.log(`  [dry-run] ${name} -> ${text.length} 字`);
      stats.ok++;
      continue;
    }

    // 入库
    const rec = core.addFile(book.id, buf, { name, note: 'study-import' });
    stats.ok++;

    if (args.study) {
      const laid = layStudy({ name, ext, fp, buf, hash, text });
      report.push({ name, status: 'imported', fileId: rec.id, chars: text.length, pages: laid.pages, seq: laid.base });
      console.log(`  [导入] ${name} -> ${text.length} 字 / ${laid.pages} 页 -> 课程资料/${laid.base}.md`);
    } else {
      report.push({ name, status: 'imported_only', fileId: rec.id, chars: text.length });
      console.log(`  [导入] ${name} -> ${text.length} 字（未铺 study）`);
    }
  }

  console.log('\n=== 汇总 ===');
  console.log(JSON.stringify(stats, null, 2));
  console.log('书目录：' + bookDir);
  if (args.study) console.log('study 目录：' + studyDir);

  if (stats.failed > 0 && stats.ok === 0) process.exit(2);
  if (stats.failed > 0 || stats.noText > 0) process.exit(3);
  process.exit(0);
}

main().catch((e) => {
  console.error('FATAL:', e && e.stack || e);
  process.exit(1);
});
