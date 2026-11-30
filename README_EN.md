
> 🌐 中文：[README.md](./README.md)

<div align="center">

# Review Library

**One core, five entry points, zero cloud dependency.**

[![version](https://img.shields.io/badge/version-1.8.2-blue.svg)](package.json)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![tests](https://img.shields.io/badge/tests-24%2F25%20suites-brightgreen.svg)
[![offline-first](https://img.shields.io/badge/offline--first-local%20only-orange.svg)](#honest-limits)

**[Quick Start](#quick-start) &nbsp;·&nbsp; [Screenshots](#screenshots)**

</div>

> Most "AI organize-my-notes" tools copy their engine into every entry point — fix one thing, break three. Review Library does the opposite: **one shared `core/` behind five thin entry points**. Import PDF / PPT / Word / images → build a **book** → let an LLM analyze the **whole book at once** → get an endlessly expandable **mindmap** and a **question-type index**. Everything lands on local disk, offline-first, with the frontend making **zero external calls**.

## Why This Project

- **Genuinely low-effort.** Drop in PDF / PPT / Word / images → hit "Analyze" once → get an expandable mindmap, a question-type index, practice questions, and four-level review scheduling. Exam-point compendium and syllabus are filled in automatically in parallel.
- **Images stay glued to their question.** Images from OOXML are extracted as **original bytes** (SHA-identical — no redrawing, no re-encoding). Optionally let a vision model actually read the image before deciding which question it belongs to, instead of guessing from captions.
- **A real review loop.** Answers are withheld until after you submit; four-level self-rating (Again / Hard / Got it / Too easy) reschedules the next review; the shelf shows "how many cards are due today".
- **Configure the key once.** A single server-side authority (env `SILICONFLOW_API_KEY` or local `library/settings.json`); the frontend sees only a masked value, and a one-click "Find models" lists every model on your account. DSH / expert hosts' `DSH_LLM_*` / `REVIEW_LLM_*` are recognized too.
- **Portable.** The DSH plugin no longer hardcodes the author's machine paths — `__AUTO__` plus an install stamp let the same plugin source locate the shared core on any machine.
- **One core, five entry points.** Built-in browser / PWA, desktop Electron, HTTP, DSH plugin, and the WorkBuddy expert all call the same `core/` through `core/app-host.js`. Capabilities are declared once in `core/capabilities.js`; drift is caught by a gate.

## Core Capabilities

| Area | What it does |
|---|---|
| Build & import | A book = your real files + one whole-book LLM analysis; files land in `library/books/<id>/`, images deduplicated by original bytes / SHA |
| Mindmap | Chapter → section → point → subtype, expandable, three layouts; short labels wrap without clipping, explanation shown in the side panel |
| Question-type index & practice | Stem + options / images delivered together, answers appear only after grading; four-level self-rating reschedules the next review |
| Exam points / syllabus / slides | Auto-generated in parallel after a successful analysis; can also be regenerated per book |
| Cross-index | Mindmap, outline, question types, exam points, syllabus and sources cross-link — six views of one analysis |
| Model config | The server holds the key and lists available models; the frontend never touches the raw key |
| Study workflows (study-buddy) | Bundles the full `Liunian06/study-buddy` workflow set: 10 routed workflows + 21 references + 17 templates + 7 scripts; `study-import.mjs` lays any PDF/PPT/Word into a fixed `course material / draft / mistake book` layout using local `pdf-parse` — zero API key |

## Screenshots

| Shelf | Mindmap | Overview |
|---|---|---|
| ![Shelf](docs/screenshots/shelf.png) | ![Mindmap](docs/screenshots/mindmap.png) | ![Overview](docs/screenshots/overview.png) |

| Map zoom | Study hint (no answers) | In-place reader |
|---|---|---|
| ![Map zoom](docs/screenshots/gif-map-zoom.gif) | ![Study hint](docs/screenshots/gif-study-hint.gif) | ![Reader](docs/screenshots/gif-reader.gif) |

## Quick Start

```bash
git clone <this-repo> review-library
cd review-library
npm install
# Option 1: local service (recommended) — on Windows double-click 启动.bat
# open http://localhost:5178/workbench/
# Option 2: just run the core tests
npm test
```

Model config (environment variables only — nothing is written into the repo):

```bash
# Windows (user-level, set once and it persists)
setx SILICONFLOW_API_KEY "sk-..."
# Optional: model name; defaults to deepseek-ai/DeepSeek-V4.1-Flash
setx SILICONFLOW_MODEL "deepseek-ai/DeepSeek-V4.1-Flash"
```

You can also open "Settings → Models & Keys" in the app, fill it in once and save. The key lands in `library/` (gitignored) and never enters Git.

## Study Workflows (merged from study-buddy)

The author of `ko-lesson` upgraded it to `Liunian06/study-buddy` (43 star, MIT). Its full workflow set now lives in `skills/study-buddy/` (70 files / 559 KB), with four necessary adaptations documented in `skills/study-buddy/ADAPTER.md`:

- **Cloud OCR → local extraction**: `core/extract.js` (pdf-parse / OOXML) with `【P.N】` page anchors — zero API key.
- **Own data directory → existing book library**: maps to `library/books/<id>/study/` (course material / draft / mistake book / crash-plan), no parallel store.
- **Auto-update disabled**: upstream pulls would overwrite the local adaptations.
- **Author donation / group QR codes removed**: not our assets.

`scripts/study-import.mjs` bridges the two:

```bash
node scripts/study-import.mjs homework.pdf --course "Physics B-2"           # import + lay out study/
node scripts/study-import.mjs homework.pdf --course "Physics B-2" --dry-run # preview only
```

Verified behaviour: an existing same-name book is reused (never duplicated); an already-imported file is skipped for storage but **still gets its study layout** (skip ≠ done); page anchors come from `segmentText` (`【P.N】`, not the raw `[[PAGE:N]]` marker); resolution order is explicit env override > bundled vendor > legacy sibling-skills layout. **30/30 suites still green** after the merge.

**Boundary**: PDF-embedded images are not extracted (`core/images.js` only handles pptx/docx OOXML), so question figures need separate extraction. The "pass the exam fast" focus of study-buddy coexists with this project's "whole-book structuring" focus — neither overrides the other.

## Honest Limits

- **The cloud engine sends your material text to the address you fill in and costs your own API fees** (at most one extra retry call). The settings page says so in plain language. Leave the key empty for pure local use.
- **Key storage follows the entry point (the two are now consistent)**: address / model / params live in `localStorage`, while the **key lives only in `sessionStorage`** (gone when the tab closes). A shared PC or local malware could still read the in-session key (no master-password encryption) — clear site data when done on a public machine.
- **The local engine produces no new knowledge** — rule-based extraction and template questions, lower quality than an LLM; multiple-choice and comprehensive-application questions are explicitly marked `AI补充`.
- **Local validation only checks structural facts**, not "rewriting the source into a plausible but wrong conclusion"; true semantic faithfulness would need an LLM-as-judge (extra cost) and is not implemented. **Lexical dedup misses semantic rewrites** ("cat" vs "feline"); the 0.82 threshold is empirical, not optimal.
- **Cross-book "Today's Review" is a custom aggregation for multi-subject exam prep, not native Anki behavior**; the four-level scheduler is an interpretable simple SRS, not the official 17-weight FSRS formula, and has no ML weight fitting.
- **No screenshot OCR, semantic-embedding dedup, or unlimited tree classification** (currently book → fixed layer → material, three levels). Office layout is not reproduced 100%.
- **Full-text search is still a sequential scan with no inverted index** — it gets slower with many books (a documented known limitation).
- **Backups exclude API keys by design** (re-enter them after restore); the default window's model config (`core_llm_cfg`) lives in browser `localStorage` and is outside the whole-library backup.
- **Whole-library backups skip files over 180 MB** (listed explicitly, copied manually) — no silent loss.
