/**
 * TeachingFusion — 累计式教学思想融合层
 *
 * 把 universal-teaching v8.1 的方法论优先范式，以「只读展示 + 交互」的方式
 * 接进复习图书馆的知识点详情页与课堂页。零侵入：不依赖 App.tsx 的任何状态，
 * 只读 StudyTask 现有字段；没有结构化数据的区块不硬凑、不显示。
 *
 * 四块：① 方法论地图 ② 概念四样 ③ 交互图示 ④ 反向出题三态
 */
import { useMemo, useState } from "react";
import type { StudyTask } from "../types";

// ---------------------------------------------------------------------------
// 文本解析：从讲解纯文本里抽结构化块
// 讲解 prompt 会产出带固定抬头的小节，这里按抬头切块。
// ---------------------------------------------------------------------------

type Block = { label: string; body: string };

const KNOWN_LABELS = [
  "开场困惑", "方法论地图", "方法", "核心动作", "触发信号", "失效条件", "成立条件",
  "精确是什么", "不引入会怎样", "边界", "边界反例", "易混", "易混成对",
  "零值", "当场推导", "交叉验算", "方法论模板", "一句话",
  "经典可做", "进阶可做", "失效", "结论", "例题", "易错点",
];

function splitBlocks(text: string): Block[] {
  if (!text) return [];
  const lines = text.split(/\n/);
  const blocks: Block[] = [];
  let cur: Block | null = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    // 抬头匹配：形如「开场困惑：…」「核心动作 — …」「方法① 高斯面法：…」
    // 抬头允许内部空格（如「方法① 高斯面法」），用非贪婪限长
    const m = line.match(/^(.{2,14}?)[：:]\s*(.+)$/);
    const dash = line.match(/^(.{2,14}?)\s*[—-]\s*(.+)$/);
    const candidate = (m || dash)?.[1] || "";
    const isLabel = KNOWN_LABELS.some((k) => candidate.includes(k)) ||
      /^方法[①②③④一二三四0-9]/.test(candidate);
    if (isLabel) {
      if (cur) blocks.push(cur);
      cur = { label: candidate, body: (m || dash)?.[2] || "" };
    } else if (cur) {
      cur.body = cur.body ? `${cur.body}\n${line}` : line;
    }
  }
  if (cur) blocks.push(cur);
  return blocks;
}

function pick(blocks: Block[], keys: string[]): Block[] {
  return blocks.filter((b) => keys.some((k) => b.label.includes(k)));
}

// ---------------------------------------------------------------------------
// 区块一：方法论地图
// ---------------------------------------------------------------------------

type MethodEntry = { name: string; core: string; trigger: string; fail: string };

function parseMethods(blocks: Block[]): MethodEntry[] {
  const out: MethodEntry[] = [];
  const methodBlocks = pick(blocks, ["方法"]);
  for (const b of methodBlocks) {
    if (/地图|模板|对比|总复盘/.test(b.label)) continue;
    out.push({
      name: b.label.replace(/^方法[①②③④一二三四0-9\s]*/, "") || b.label,
      core: pick(blocks, ["核心动作"]).map((x) => x.body).join(" ") || b.body,
      trigger: pick(blocks, ["触发信号"]).map((x) => x.body).join(" "),
      fail: pick(blocks, ["失效条件"]).map((x) => x.body).join(" "),
    });
    if (out.length >= 2) break; // 地图最多列两套，符合正本「能列2套必须列2套」
  }
  return out;
}

function MethodMap({ blocks, hasAiText }: { blocks: Block[]; hasAiText: boolean }) {
  const [open, setOpen] = useState(true);
  const puzzles = pick(blocks, ["开场困惑", "困惑"]);
  const methods = parseMethods(blocks);
  const template = pick(blocks, ["方法论模板", "一句话"]);

  return (
    <section className="tf-block">
      <button className="tf-head" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="tf-head-title">方法论地图</span>
        <span className="tf-head-sub">先立地图，再进细节</span>
        <span className="tf-chevron">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="tf-body">
          {!hasAiText && (
            <p className="tf-empty">讲解尚未生成。点上方「生成讲解」，AI 会按方法论地图格式产出。</p>
          )}
          {puzzles.length > 0 && (
            <div className="tf-sub">
              <div className="tf-sub-label">开场 · 先答困惑</div>
              {puzzles.map((b, i) => <p key={i} className="tf-p">{b.body}</p>)}
            </div>
          )}
          {methods.length > 0 ? (
            <div className="tf-method-grid">
              {methods.map((m, i) => (
                <div className="tf-method-card" key={i}>
                  <div className="tf-method-name">方法{i + 1} · {m.name}</div>
                  <dl className="tf-dl">
                    <dt>核心动作</dt><dd>{m.core || "见讲解正文"}</dd>
                    <dt>触发信号</dt><dd>{m.trigger || "—"}</dd>
                    <dt>失效条件</dt><dd className="tf-fail">{m.fail || "—"}</dd>
                  </dl>
                </div>
              ))}
            </div>
          ) : hasAiText ? (
            <p className="tf-empty">这段讲解未含结构化方法条目，可点「生成讲解」按地图格式重出。</p>
          ) : null}
          {template.length > 0 && (
            <div className="tf-sub tf-template">
              <div className="tf-sub-label">结尾 · 方法论模板</div>
              {template.map((b, i) => <p key={i} className="tf-p">{b.body}</p>)}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 区块二：概念四样
// ---------------------------------------------------------------------------

function ConceptFour({ blocks, hasAiText }: { blocks: Block[]; hasAiText: boolean }) {
  const [open, setOpen] = useState(true);
  const four = [
    { key: "精确是什么", label: "精确是什么", hint: "不用「大概」「类似」" },
    { key: "不引入会怎样", label: "不引入会怎样", hint: "摆出麻烦场景" },
    { key: "边界", label: "边界何时不成立", hint: "给反例" },
    { key: "易混", label: "最容易和谁搞混", hint: "成对划清" },
  ].map((f) => ({ ...f, body: pick(blocks, [f.key]).map((b) => b.body).join(" ") }));
  const filled = four.filter((f) => f.body);

  if (!filled.length) return null; // 没有结构化四样，不显示（不硬凑）

  return (
    <section className="tf-block">
      <button className="tf-head" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="tf-head-title">概念四样</span>
        <span className="tf-head-sub">{filled.length}/4 已覆盖</span>
        <span className="tf-chevron">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="tf-body tf-four-grid">
          {four.map((f) => (
            <div className={`tf-four-card ${f.body ? "" : "tf-four-missing"}`} key={f.key}>
              <div className="tf-four-label">{f.label}</div>
              <div className="tf-four-hint">{f.hint}</div>
              <p className="tf-four-body">{f.body || "讲解未覆盖这一样"}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 区块三：交互图示（真 Web Coding：拖滑块，E/V 实时变化）
// 只在高斯/球壳类知识点挂载；其余不显示（不造假）
// ---------------------------------------------------------------------------

function GaussViz() {
  const [t, setT] = useState(70); // 高斯面半径 = R * t/50，范围 0.2R ~ 2R
  const r = t / 50; // 相对半径 r/R
  // 均匀带电球壳：内部 E=0, V=常数；外部 E∝1/r², V∝1/r
  const E = r <= 1 ? 0 : 1 / (r * r);
  const V = r <= 1 ? 1 : 1 / r;
  const R = 60; // 球壳像素半径
  const rp = Math.round(R * r); // 高斯面像素半径
  // 曲线：横轴 0.2R~2R，纵轴归一化
  const W = 260, H = 130, PAD = 16;
  const xOf = (rr: number) => PAD + ((rr - 0.2) / (2 - 0.2)) * (W - 2 * PAD);
  const yOf = (v: number) => H - PAD - (Math.min(v, 1) / 1) * (H - 2 * PAD);
  const pts = (fn: (rr: number) => number) => {
    const arr: string[] = [];
    for (let rr = 0.2; rr <= 2.0001; rr += 0.04) arr.push(`${xOf(rr).toFixed(1)},${yOf(fn(rr)).toFixed(1)}`);
    return arr.join(" ");
  };
  const eCurve = pts((rr) => (rr <= 1 ? 0 : 1 / (rr * rr)));
  const vCurve = pts((rr) => (rr <= 1 ? 1 : 1 / rr));

  return (
    <section className="tf-block">
      <div className="tf-head-static">
        <span className="tf-head-title">交互图示 · 高斯面内外 E / V</span>
        <span className="tf-head-sub">拖滑块，看场强与电势实时变化</span>
      </div>
      <div className="tf-viz">
        <div className="tf-viz-figure">
          <svg viewBox={`0 0 160 160`} className="tf-viz-svg" aria-label="高斯面示意图">
            <circle cx="80" cy="80" r={R * 0.9} className="tf-viz-shell" />
            <circle cx="80" cy="80" r={Math.min(rp * 0.9, 150)} className="tf-viz-gauss" />
            <circle cx="80" cy="80" r="3" className="tf-viz-center" />
          </svg>
          <div className="tf-viz-legend">
            <span><i className="tf-dot-shell" />带电球壳 R</span>
            <span><i className="tf-dot-gauss" />高斯面 r={r.toFixed(2)}R</span>
          </div>
        </div>
        <div className="tf-viz-chart">
          <svg viewBox={`0 0 ${W} ${H}`} className="tf-viz-chart-svg" aria-label="E 和 V 随半径变化曲线">
            <line x1={xOf(1)} y1={PAD} x2={xOf(1)} y2={H - PAD} className="tf-viz-axis" />
            <polyline points={eCurve} className="tf-viz-e" />
            <polyline points={vCurve} className="tf-viz-v" />
            <line x1={xOf(r)} y1={PAD} x2={xOf(r)} y2={H - PAD} className="tf-viz-cursor" />
            <circle cx={xOf(r)} cy={yOf(E)} r="4" className="tf-viz-e-pt" />
            <circle cx={xOf(r)} cy={yOf(V)} r="4" className="tf-viz-v-pt" />
          </svg>
          <div className="tf-viz-legend">
            <span><i className="tf-dot-e" />E（红）</span>
            <span><i className="tf-dot-v" />V（绿）</span>
          </div>
        </div>
      </div>
      <input
        className="tf-viz-range"
        type="range"
        min="20" max="100" value={t}
        onChange={(e) => setT(Number(e.target.value))}
        aria-label="高斯面半径"
      />
      <div className="tf-viz-nums">
        <span>r = {r.toFixed(2)}R · {r <= 1 ? "壳内" : "壳外"}</span>
        <span className="tf-viz-e-num">E = {E === 0 ? "0" : E.toFixed(3)}</span>
        <span className="tf-viz-v-num">V = {V.toFixed(3)}</span>
      </div>
      <p className="tf-viz-note">
        {r <= 1
          ? "壳内 E=0：不是因为高斯定理，而是「均匀 + 球对称」下壳面元两两抵消；高斯定理只把它算得更快。"
          : "壳外 E∝1/r²、V∝1/r：把全部电荷当作球心点电荷，这是对称性的结果。"}
      </p>
    </section>
  );
}

function shouldShowGauss(module: StudyTask): boolean {
  const text = `${module.title} ${module.exam_points || ""} ${module.evidence || ""}`;
  return /高斯|球壳|球对称|电通量|电场强度.*球/.test(text);
}

// ---------------------------------------------------------------------------
// 区块四：反向出题三态
// ---------------------------------------------------------------------------

function ReverseQuestions({ module, blocks }: { module: StudyTask; blocks: Block[] }) {
  const [open, setOpen] = useState(true);
  const q = module.practice_questions || "";
  const tri = ["经典可做", "进阶可做", "失效"].map((k) => ({
    key: k,
    body: pick(blocks, [k]).map((b) => b.body).join(" "),
  }));
  const hasTri = tri.some((x) => x.body);
  if (!q && !hasTri) return null;

  return (
    <section className="tf-block">
      <button className="tf-head" type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <span className="tf-head-title">反向出题 · 三态</span>
        <span className="tf-head-sub">经典 / 进阶 / 失效</span>
        <span className="tf-chevron">{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="tf-body">
          {hasTri ? (
            <div className="tf-tri-grid">
              {tri.map((x) => (
                <div className={`tf-tri-card tf-tri-${x.key === "失效" ? "fail" : x.key === "经典可做" ? "classic" : "advanced"}`} key={x.key}>
                  <div className="tf-tri-label">{x.key}</div>
                  <p className="tf-tri-body">{x.body || "讲解未给这一态的题"}</p>
                </div>
              ))}
            </div>
          ) : null}
          {q && (
            <div className="tf-sub">
              <div className="tf-sub-label">本知识点配套题（AI 生成）</div>
              <p className="tf-p">{q}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// 总装
// ---------------------------------------------------------------------------

export default function TeachingFusion({ module, stage }: { module: StudyTask; stage?: "concept" | "method" }) {
  const blocks = useMemo(() => splitBlocks(module.explanation || ""), [module.explanation]);
  const hasAiText = !!module.explanation;
  const showGauss = shouldShowGauss(module);
  const anyContent = hasAiText || module.practice_questions || showGauss;
  if (!anyContent) return null; // 全空则整块不显示

  // stage 分流：课堂四阶段按阶段只显示对应内容；不传 stage（模块详情页）显示全部。
  const showMethod = stage !== "concept";
  const showConcept = stage !== "method";

  return (
    <div className="teaching-fusion">
      <div className="tf-banner">
        <span className="tf-banner-mark">教</span>
        <span>
          <strong>{stage === "method" ? "方法论分解" : stage === "concept" ? "概念讲解" : "方法论优先"}</strong>
          <small>{stage === "method" ? "先立地图 · 方法分支 · 失效边界 · 三态出题" : stage === "concept" ? "精确是什么 · 不引入会怎样 · 边界 · 易混" : "先立地图 · 概念四样 · 当场推导 · 三态出题"}</small>
        </span>
      </div>
      {showMethod && <MethodMap blocks={blocks} hasAiText={hasAiText} />}
      {showConcept && <ConceptFour blocks={blocks} hasAiText={hasAiText} />}
      {showConcept && showGauss && <GaussViz />}
      {showMethod && <ReverseQuestions module={module} blocks={blocks} />}
    </div>
  );
}
