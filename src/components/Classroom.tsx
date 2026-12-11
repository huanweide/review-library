/**
 * 课堂 · 四阶段单列沉浸流（复习图书馆）
 *
 * 阶段：概念讲解 → 方法论分解 → 题目闯关 → 模拟考。
 * 零侵入：只读 StudyTask 现有字段，不改后端、不改 storage、不改 prompt。
 * 概念四样/方法论/交互图示/三态出题复用 TeachingFusion 的解析，不在本组件重复实现。
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BookOpenText, Brain, CheckCircle, ClipboardText, Target } from "@phosphor-icons/react";
import type { StudyTask } from "../types";
import { judgeAnswer, questionsForModule, type BankQuestion } from "../questionBank";
import {
  optionReviewList, buildAnswerLayers, feedbackMode, revealState,
  loadExplainCache, saveExplainCache, mergeExplainCache,
  type QuestionExplanation, type FeedbackMode,
} from "../explanation";
import TeachingFusion from "./TeachingFusion";

type Stage = "concept" | "method" | "challenge" | "exam";

const STAGES: { id: Stage; no: string; label: string; hint: string; Icon: typeof BookOpenText }[] = [
  { id: "concept", no: "壹", label: "概念讲解", hint: "先讲透，再做题", Icon: BookOpenText },
  { id: "method", no: "贰", label: "方法论", hint: "方法分支与失效边界", Icon: Brain },
  { id: "challenge", no: "叁", label: "题目闯关", hint: "逐题过，掌握度爬升", Icon: Target },
  { id: "exam", no: "肆", label: "模拟考", hint: "掌握度满格才解锁", Icon: ClipboardText },
];

type ParsedQ = { stem: string; answer: string };

/** 题目解析：以题号行作为新题起点，其后的「参考答案/解析」行归入当前题，不单独成题。 */
function parseQuestions(raw: string | undefined): ParsedQ[] {
  if (!raw) return [];
  const out: ParsedQ[] = [];
  const answerHead = /^(参考答案|答案|解析|参考方向|得分要点)\s*[:：]/;
  for (const line of raw.split(/\n+/)) {
    const text = line.trim();
    if (!text) continue;
    const numbered = text.match(/^\s*\d+\s*[.、)]\s*(.+)$/);
    if (numbered) {
      out.push({ stem: numbered[1].trim(), answer: "" });
      continue;
    }
    if (!out.length) continue;
    const last = out[out.length - 1];
    if (answerHead.test(text)) {
      last.answer = text.replace(answerHead, "").trim();
    } else {
      // 续行并入题干（题干换行），不新建题
      last.stem += ` ${text}`;
    }
  }
  return out.filter((q) => q.stem.length > 1);
}

/** 课堂进度持久化：按项目隔离，避免切项目串数据；只存必要字段。 */
const progressKey = (projectId: string) => `tiandao-classroom:${projectId}`;
type AnswerRecord = { picked: string[]; verdict: "correct" | "wrong" };
type SavedProgress = {
  moduleIdx: number;
  mastered: string[];
  answers: Record<string, AnswerRecord>;
  notes: Record<string, string>;
  feedback?: string;  // 双反馈模式：instant / deferred
};
function loadProgress(projectId: string): SavedProgress | null {
  try {
    const raw = localStorage.getItem(progressKey(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.mastered)) return null;
    return {
      moduleIdx: Number(parsed.moduleIdx) || 0,
      mastered: parsed.mastered.filter((x: unknown) => typeof x === "string"),
      answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
      feedback: typeof parsed.feedback === "string" ? parsed.feedback : undefined,
    };
  } catch { return null; }
}

export default function Classroom({
  modules,
  questions,
  projectId,
  projectTitle,
  onOpenModule,
  onGenerateMock,
  onGoMaterials,
  onExplain,
}: {
  modules: StudyTask[];
  questions: BankQuestion[];
  projectId: string;
  projectTitle: string;
  onOpenModule: (module: StudyTask) => void;
  onGenerateMock: () => void;
  onGoMaterials: () => void;
  onExplain?: (questions: BankQuestion[]) => Promise<Record<string, QuestionExplanation>>;
}) {
  const [stage, setStage] = useState<Stage>("concept");
  // F1: 进度按项目持久化；F4: projectId 变化重新初始化（组件带 key 时也会重挂载）
  const [moduleIdx, setModuleIdx] = useState(() => loadProgress(projectId)?.moduleIdx ?? 0);
  const [mastered, setMastered] = useState<Set<string>>(() => new Set(loadProgress(projectId)?.mastered ?? []));
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>(() => loadProgress(projectId)?.answers ?? {});
  const [notes, setNotes] = useState<Record<string, string>>(() => loadProgress(projectId)?.notes ?? {});
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  // 逐项解析缓存（按题 id，跨会话持久）；展开态（按题 id，仅本次会话）。
  const [explanations, setExplanations] = useState<Record<string, QuestionExplanation>>(() => loadExplainCache());
  const [expandedAnswers, setExpandedAnswers] = useState<Set<string>>(() => new Set());
  const [openLayers, setOpenLayers] = useState<Record<string, Set<number>>>({});
  const [explainBusy, setExplainBusy] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackMode>(() => feedbackMode(loadProgress(projectId)));
  // 题库题答案是否已揭开（instant 提交即揭；deferred 整组统一揭晓）
  const [answerRevealed, setAnswerRevealed] = useState<Set<string>>(() => new Set());

  const ordered = useMemo(
    () => [...modules].sort((a, b) => (a.importance_rank ?? 999) - (b.importance_rank ?? 999)),
    [modules]
  );
  const current = ordered[Math.min(moduleIdx, Math.max(ordered.length - 1, 0))];
  // F4: 只统计仍存在的模块 id，切项目/删模块后不会 >100%
  const liveMastered = useMemo(() => {
    const ids = new Set(ordered.map((m) => m.id));
    return new Set([...mastered].filter((id) => ids.has(id)));
  }, [mastered, ordered]);
  const mastery = ordered.length ? Math.round((liveMastered.size / ordered.length) * 100) : 0;
  const allMastered = ordered.length > 0 && liveMastered.size >= ordered.length;
  const stageIndex = STAGES.findIndex((s) => s.id === stage);
  // 真题库：按模块 source_section 精确定位原题，取不到就空着，绝不编题。
  const moduleQuestions = useMemo(
    () => questionsForModule(current?.source_section, current?.title || "", questions, 8),
    [current?.source_section, current?.title, questions]
  );
  const examQuestions = useMemo(
    () => (questions.length ? questions.slice(0, 30) : []),
    [questions]
  );
  const wrongQuestions = useMemo(
    () => Object.entries(answers).filter(([, record]) => record.verdict === "wrong"),
    [answers]
  );

  // 逐项解析：进入闯关/模拟考时，对当前题组里还没缓存的题按需批量生成（最多 12 题一次，控成本）。
  // 关键：React StrictMode 下 effect 会双调用，in-flight 标记必须用 ref（同步）而非 state，
  // 否则第二次调用会在第一次 cleanup 后把结果丢掉，表现为「后端 200 但前端永远没解析」。
  const explainTried = useRef<Set<string>>(new Set());
  const explainInFlight = useRef(false);
  useEffect(() => {
    if (!onExplain || explainInFlight.current) return;
    if (stage !== "challenge" && stage !== "exam") return;
    const target = stage === "challenge" ? moduleQuestions : examQuestions;
    const missing = (target || []).filter((q) => !explanations[q.id] && !explainTried.current.has(q.id)).slice(0, 12);
    if (!missing.length) return;
    missing.forEach((q) => explainTried.current.add(q.id)); // 试过一次就不再重试，避免失败后无限循环烧 API
    explainInFlight.current = true;
    setExplainBusy(true);
    onExplain(missing).then((fresh) => {
      if (!fresh || !Object.keys(fresh).length) return;
      setExplanations((prev) => {
        const merged = mergeExplainCache(prev, fresh);
        saveExplainCache(merged);
        return merged;
      });
    }).finally(() => {
      explainInFlight.current = false;
      setExplainBusy(false);
    });
  }, [stage, moduleQuestions, examQuestions, onExplain, explanations]);

  // F1: 进度变更即落盘（moduleIdx + mastered）
  useEffect(() => {
    try {
      localStorage.setItem(progressKey(projectId), JSON.stringify({
        moduleIdx,
        mastered: [...mastered],
        answers,
        notes,
        feedback,
      }));
    } catch { /* 隐私模式下 localStorage 不可用，忽略，不影响本次会话 */ }
  }, [projectId, moduleIdx, mastered, answers, notes, feedback]);

  // F4: 切换项目时重置到第一讲、概念阶段，防止越界与串数据
  useEffect(() => {
    const saved = loadProgress(projectId);
    setModuleIdx(saved?.moduleIdx ?? 0);
    setMastered(new Set(saved?.mastered ?? []));
    setAnswers(saved?.answers ?? {});
    setNotes(saved?.notes ?? {});
    setPicked({});
    setStage("concept");
    setRevealed(new Set());
    setFeedback(feedbackMode(saved ? { feedback: saved.feedback } : null));
    setExpandedAnswers(new Set());
    setOpenLayers({});
    setAnswerRevealed(new Set());
    setExplanations(loadExplainCache());
    explainTried.current.clear();
  }, [projectId]);

  if (!ordered.length) {
    return (
      <section className="cl-room">
        <div className="cl-empty">
          <h2>书阁还没有知识点</h2>
          <p>先导入资料，再去计划页生成知识模块。书阁会把资料拆成一个个可讲透的知识点。</p>
          <button type="button" onClick={onGoMaterials}>去导入资料 <ArrowRight size={18} weight="bold" /></button>
        </div>
      </section>
    );
  }

  const toggleMastered = () => {
    if (!current) return;
    setMastered((prev) => {
      const next = new Set(prev);
      if (next.has(current.id)) next.delete(current.id);
      else next.add(current.id);
      return next;
    });
  };

  const textQuestions = parseQuestions(current?.practice_questions);

  const togglePick = (qid: string, key: string, multi: boolean) => {
    setPicked((prev) => {
      const current = prev[qid] || [];
      if (multi) {
        return { ...prev, [qid]: current.includes(key) ? current.filter((x) => x !== key) : [...current, key] };
      }
      return { ...prev, [qid]: [key] };
    });
  };

  const submitAnswer = (q: BankQuestion) => {
    const selection = picked[q.id] || [];
    if (!selection.length) return;
    const verdict = judgeAnswer(q, selection);
    setAnswers((prev) => ({ ...prev, [q.id]: { picked: selection, verdict } }));
    if (verdict === "correct" && current) {
      setMastered((prev) => new Set(prev).add(current.id));
    }
    // instant：提交即揭晓答案；deferred：只记录，等整组统一揭晓
    if (feedbackMode({ feedback }) === "instant") {
      setAnswerRevealed((prev) => new Set(prev).add(q.id));
    }
  };

  /** 切换答案展开/收起（点一下看全文，再点收回） */
  const toggleAnswerExpand = (qid: string) => {
    setExpandedAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(qid)) next.delete(qid); else next.add(qid);
      return next;
    });
  };

  /** 切换某个解析层的展开（默认只开第 0 层答案梳理） */
  const toggleLayer = (qid: string, layerIdx: number) => {
    setOpenLayers((prev) => {
      const cur = prev[qid] || new Set<number>([0]);
      const next = new Set(cur);
      if (next.has(layerIdx)) next.delete(layerIdx); else next.add(layerIdx);
      return { ...prev, [qid]: next };
    });
  };

  const retryWrong = () => {
    const ids = new Set(wrongQuestions.map(([id]) => id));
    setAnswers((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.has(id))));
    setPicked((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !ids.has(id))));
  };

  const renderBankQuestion = (q: BankQuestion, prefix: string) => {
    const record = answers[q.id];
    const selection = picked[q.id] || [];
    const multi = q.type === "multiple";
    const mode = feedbackMode({ feedback });
    const revealed = answerRevealed.has(q.id);
    const exp = explanations[q.id];
    const review = optionReviewList(q, exp);
    const layers = exp ? buildAnswerLayers(exp) : [];
    const expanded = expandedAnswers.has(q.id);
    const openSet = openLayers[q.id] || new Set<number>([0]);

    return (
      <article key={`${prefix}-${q.id}`} className={`cl-q ${record ? (record.verdict === "correct" ? "resolved correct" : "resolved wrong") : ""} mode-${mode}`}>
        <div className="cl-q-stem">
          <span className="cl-q-no">{q.number}</span>
          <span>{q.stem}</span>
        </div>
        <div className="cl-q-source">{q.section} · {q.sourceTitle} · 资料原题</div>
        <div className="cl-q-options">
          {q.options.map((option) => {
            const on = selection.includes(option.key);
            const row = review.find((r) => r.key === option.key);
            const showRight = revealed && row?.correct;
            return (
              <button
                key={option.key}
                type="button"
                className={`cl-q-option ${on ? "on" : ""} ${showRight ? "right" : ""} ${revealed && row && !row.correct ? "muted" : ""}`}
                disabled={Boolean(record)}
                onClick={() => togglePick(q.id, option.key, multi)}
              >
                <span className="cl-q-key">{option.key}</span>{option.text}
              </button>
            );
          })}
        </div>
        {!record ? (
          <button type="button" className="cl-q-submit" disabled={!selection.length} onClick={() => submitAnswer(q)}>
            提交作答 <ArrowRight size={16} weight="bold" />
          </button>
        ) : mode === "deferred" && !revealed ? (
          <div className="cl-q-locked">已作答 · 待整组揭晓</div>
        ) : (
          <div className="cl-q-answer-block">
            <div className={`cl-q-verdict ${record.verdict}`}>
              {record.verdict === "correct" ? "答对了 · 已计入掌握度" : `再看一遍 · 正确答案 ${q.answer}`}
              {record.verdict === "wrong" && <span className="cl-q-picked">你选了 {record.picked.join("") || "未作答"}</span>}
            </div>
            {!exp && (
              <div className="cl-q-exp-hint">这一题暂无逐项解析{explainBusy ? "（正在生成…）" : ""}。</div>
            )}
            {exp && (
              <>
                <button type="button" className="cl-q-exp-toggle" onClick={() => toggleAnswerExpand(q.id)}>
                  {expanded ? "收起解析" : "展开逐项解析 ▾"}
                </button>
                {expanded && (
                  <div className="cl-q-layers">
                    {layers.map((layer, li) => (
                      <div key={li} className={`cl-layer ${openSet.has(li) ? "open" : ""}`}>
                        <button type="button" className="cl-layer-head" onClick={() => toggleLayer(q.id, li)}>
                          <span className="cl-layer-caret">{openSet.has(li) ? "▾" : "▸"}</span>
                          {layer.title}
                        </button>
                        {openSet.has(li) && (
                          <div className="cl-layer-body">
                            {layer.body && <p>{layer.body}</p>}
                            {layer.items.map((item, ii) => (
                              <p key={ii} className="cl-layer-item">{item}</p>
                            ))}
                            {!layer.body && !layer.items.length && <p className="cl-layer-empty">（资料未提供这一层）</p>}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <section className="cl-room">
      <header className="cl-room-head">
        <div className="cl-room-title">
          <span className="cl-eyebrow">课堂 · {projectTitle}</span>
          <h2>{current?.title}</h2>
          <p className="cl-room-meta">
            {ordered.length} 个知识点 · 当前第 {moduleIdx + 1} 讲 · 掌握度 {mastery}%
          </p>
        </div>
        <div className="cl-room-head-actions">
          <button
            type="button"
            className="feedback-mode-toggle"
            title="切换答题后何时显示对错与解析"
            onClick={() => setFeedback((m) => (m === "deferred" ? "instant" : "deferred"))}
          >
            {feedback === "deferred" ? "模式：答完统一揭晓" : "模式：提交即判分"}
          </button>
          <div className="cl-progress" role="img" aria-label={`掌握度 ${mastery}%`}>
            <div className="cl-progress-bar" style={{ width: `${mastery}%` }} />
          </div>
        </div>
      </header>

      <nav className="cl-stages" aria-label="四阶段">
        {STAGES.map((s, i) => {
          const locked = s.id === "exam" && !allMastered;
          return (
            <button
              key={s.id}
              type="button"
              className={`cl-stage ${stage === s.id ? "active" : ""} ${locked ? "locked" : ""}`}
              onClick={() => { if (!locked) setStage(s.id); }}
              disabled={locked}
            >
              <span className="cl-stage-no">{s.no}</span>
              <s.Icon size={20} weight={stage === s.id ? "fill" : "regular"} />
              <span className="cl-stage-label">{s.label}</span>
              <small>{locked ? "掌握度满格解锁" : s.hint}</small>
            </button>
          );
        })}
      </nav>

      <div className="cl-lesson">
        {(stage === "concept" || stage === "method") && (
          <TeachingFusion module={current} stage={stage} />
        )}

        {stage === "challenge" && (
          <div className="cl-challenge">
            <h3 className="cl-block-title">逐题闯关 · {current?.title}</h3>
            {moduleQuestions.length > 0 && (
              <>
                <p className="cl-challenge-hint">
                  以下 {moduleQuestions.length} 题按这一讲的资料出处从原题库精确取出。先选再提交，答对计入掌握度，答错进错题列表。
                </p>
                {moduleQuestions.map((q) => renderBankQuestion(q, "module"))}
                {feedback === "deferred" && moduleQuestions.length > 0 && (
                  <button type="button" className="cl-reveal-all" onClick={() => {
                    setAnswerRevealed((prev) => new Set([...prev, ...moduleQuestions.filter((q) => answers[q.id]).map((q) => q.id)]));
                  }}>
                    统一揭晓全部已作答题目
                  </button>
                )}
              </>
            )}
            {textQuestions.length > 0 && (
              <>
                <p className="cl-challenge-hint">先自己想答案，再点「看参考」核对。题库摘自资料原文。</p>
                {textQuestions.map((q, i) => {
                  const key = `${current.id}-q${i}`;
                  const open = revealed.has(key);
                  return (
                    <article key={key} className="cl-q">
                      <div className="cl-q-stem"><span className="cl-q-no">{i + 1}</span>{q.stem}</div>
                      {open && (
                        <div className="cl-q-answer">
                          {q.answer
                            ? `参考要点：${q.answer}`
                            : `参考方向：${current?.exam_points || current?.evidence || "回看这一讲的讲解与原文依据。"}`}
                        </div>
                      )}
                      <button type="button" className="secondary" onClick={() => setRevealed((prev) => {
                        const next = new Set(prev);
                        if (next.has(key)) next.delete(key); else next.add(key);
                        return next;
                      })}>
                        {open ? "收起参考" : "看参考"}
                      </button>
                    </article>
                  );
                })}
              </>
            )}
            {!moduleQuestions.length && !textQuestions.length && (
              <div className="cl-noq">
                这一讲在资料里没有对应题目。可先看上面的概念四样与方法论，再点下方「我已掌握」推进。
              </div>
            )}
            {wrongQuestions.length > 0 && (
              <div className="cl-wrong">
                <h4>错题本 · {wrongQuestions.length} 题</h4>
                <ul>
                  {wrongQuestions.map(([id, record]) => {
                    const q = questions.find((item) => item.id === id);
                    if (!q) return null;
                    return (
                      <li key={id}>
                        <span>{q.section} 第{q.number}题 · 正确答案 {q.answer} · 你选了 {record.picked.join("") || "未作答"}</span>
                        <span className="cl-wrong-stem">{q.stem}</span>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className="secondary" onClick={retryWrong}>清空错题并重练</button>
              </div>
            )}
            <div className="cl-note">
              <label htmlFor={`note-${current?.id || ""}`}>我自己想通的那一步（自动保存）</label>
              <textarea
                id={`note-${current?.id || ""}`}
                value={notes[current?.id || ""] || ""}
                placeholder="用自己的话写下这一讲最卡你的一步，刷新后还在。"
                onChange={(event) => setNotes((prev) => ({ ...prev, [current?.id || ""]: event.target.value }))}
              />
            </div>
            <button type="button" className={`cl-master ${liveMastered.has(current?.id || "") ? "done" : ""}`} onClick={toggleMastered}>
              <CheckCircle size={18} weight="bold" />
              {liveMastered.has(current?.id || "") ? "已掌握 · 点此取消" : "我已掌握这一讲"}
            </button>
          </div>
        )}

        {stage === "exam" && (
          <div className="cl-exam">
            <h3 className="cl-block-title">整套模拟考</h3>
            {allMastered ? (
              <>
                <p className="cl-challenge-hint">
                  本卷只从已导入资料的真题库组卷，共 {examQuestions.length} 题。题库不足时不会编造题目。
                </p>
                {examQuestions.length > 0 ? (
                  <>
                    {examQuestions.map((q) => renderBankQuestion(q, "exam"))}
                    {feedback === "deferred" && examQuestions.length > 0 && (
                      <button type="button" className="cl-reveal-all" onClick={() => {
                        setAnswerRevealed((prev) => new Set([...prev, ...examQuestions.filter((q) => answers[q.id]).map((q) => q.id)]));
                      }}>
                        统一揭晓全部已作答题目
                      </button>
                    )}
                  </>
                ) : (
                  <div className="cl-noq">资料里没有解析出可用原题，书阁不编造整卷。请先导入带答案的题目资料。</div>
                )}
                <div className="cl-exam-actions">
                  <button type="button" onClick={onGenerateMock}>让 AI 另出一套卷 <ArrowRight size={18} weight="bold" /></button>
                </div>
              </>
            ) : (
              <p>还有 {ordered.length - liveMastered.size} 个知识点没掌握。闯完全部关卡才解锁整卷。</p>
            )}
          </div>
        )}
      </div>

      <footer className="cl-room-foot">
        <button
          type="button"
          className="secondary"
          disabled={moduleIdx <= 0}
          onClick={() => setModuleIdx((i) => Math.max(0, i - 1))}
        >
          上一讲
        </button>
        <button
          type="button"
          disabled={stageIndex >= STAGES.length - 1 || (STAGES[stageIndex + 1]?.id === "exam" && !allMastered)}
          onClick={() => setStage(STAGES[Math.min(stageIndex + 1, STAGES.length - 1)].id)}
        >
          下一阶段 <ArrowRight size={18} weight="bold" />
        </button>
        <button
          type="button"
          className="secondary"
          disabled={moduleIdx >= ordered.length - 1}
          onClick={() => { setModuleIdx((i) => Math.min(ordered.length - 1, i + 1)); setStage("concept"); }}
        >
          下一讲
        </button>
        <button type="button" className="text-button" onClick={() => onOpenModule(current)}>进模块详情</button>
      </footer>
    </section>
  );
}
