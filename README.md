<div align="center">

# 复习图书馆

**资料扔进去，拆成带原文依据的知识点：讲透、练会、闯关、真题模拟考。跑在你自己机器上，资料不出门。**

[![version](https://img.shields.io/badge/version-1.2.4-blue.svg)](package.json)
[![frontend tests](https://img.shields.io/badge/frontend_tests-94%2F94-brightgreen.svg)](#测试)
[![backend tests](https://img.shields.io/badge/backend_tests-58%2F58-brightgreen.svg)](#测试)
[![python](https://img.shields.io/badge/python-3.10%2B-3776AB?logo=python&logoColor=white)](requirements.txt)
[![react](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=white)](package.json)
[![offline-first](https://img.shields.io/badge/offline--first-local_orange.svg)](#配置)

[三张图看懂](#三张图看懂) · [谁该用](#谁该用--谁先别用) · [优势](#它凭什么不一样) · [真机截图](#真机截图) · [快速开始](#怎么用) · [另一个项目：思维导图](https://github.com/huanweide/tiandao-mindmap)

<sub>2026-12 真机实测：导入马原三套卷子（216 题），AI 拆出 16–39 个知识点（同一份资料的两次运行），全部带原文依据与出处；整卷 30 道模拟题全部标注「资料原题」。</sub>

</div>

你把课件、教材、往年题、笔记、PDF、手写照片、视频字幕扔进来，AI 把资料拆成一个个**有原文依据的知识点模块**；每个模块能讲透、能练会、能闯关，整本学完再用**资料里的真题**组卷模拟考。AI 连接默认读本机已有的环境变量，第一次打开不用填任何 Key；也可以切换到自带 Key 或邀请码模式。数据留在本地浏览器里，不搞账号。

---

## 三张图看懂

三张图分别是功能流程、简化架构、快速上手，都按项目真实源码生成，**每个节点都标了对应的文件与行号**，不确定的地方宁可不画。明暗两套主题，细节可编辑（同目录 `visuals.json`）。

### 资料怎么变成分数

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-visuals/overview.dark.svg">
  <img alt="复习图书馆 — 从一堆资料到能上考场的分" src="docs/readme-visuals/overview.light.svg" width="820">
</picture>

### 一个进程，四块分工

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-visuals/architecture.dark.svg">
  <img alt="复习图书馆 — 一个进程，四块分工" src="docs/readme-visuals/architecture.light.svg" width="820">
</picture>

### 第一次跑通

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme-visuals/quickstart.dark.svg">
  <img alt="复习图书馆 — 第一次跑通：四步" src="docs/readme-visuals/quickstart.light.svg" width="820">
</picture>

## 谁该用 / 谁先别用

**适合你**：

- 离考试只剩一两周，手上资料是一堆 PDF、课件、往年题，没时间先整理成知识库。
- 想要「讲了就练、练完知道错哪、错了会再来」的闭环，而不是只看 AI 输出。
- 介意资料上传到别人的服务器，希望 AI 用本机已有的 Key，数据留在自己浏览器里。

**暂时不适合你**：

- 想一句提示词直接吐一整本教材的人——这里是把你的资料拆开逐个知识点推进，需要你点、你答。
- 需要多人协作、云端同步、手机端接力的人——当前是单人本地工具，没有账号体系。
- 想要精美排版讲义的人——产出是学习工作台，不是排版软件。

## 它凭什么不一样

同类工具大多能「总结资料」或「生成题目」，但很少同时做到**题目有出处、判分有闭环、整卷不编造**。这三件是这里的硬约束，不是文案：

| 差异点 | 通用 AI 聊天 | 闪卡类工具 | 复习图书馆 |
|---|---|---|---|
| 题目来源 | 模型当场编，可能不对题 | 你自己做卡或下载牌组 | 从你导入的资料原题解析，按模块出处精确定位；取不到就空着 |
| 错了之后 | 通常不记录 | 有对错统计 | 错题本 + 掌握度联动 + 清空重练，刷新不丢 |
| 整卷模拟考 | 要你手动贴题库 | 一般没有整卷概念 | 只从资料真题抽；题库不够就明说不够 |
| 上手成本 | 得会提问、会调提示词 | 要先花时间做卡 | 导入资料 → 点一次生成，零填写（本机已有 Key 时） |
| 资料去向 | 上传到服务商 | 多在本地 | 存本机浏览器 IndexedDB，密钥不进浏览器 |

六条具体能力，每条都能在源码里找到：

1. **知识点带原文依据**：每个模块都有 `evidence` 与 `source_section`，课堂讲的就是这段原文推出来的东西，不是模型自由发挥。
2. **长文分块不丢内容**：一本书几千字到几万字分块送模型，被截断的尾项丢弃、前面的完整对象全部保住（真机实测从 0 个模块救回 40 个知识点）。
3. **原题闯关**：题库按资料原文的结构化格式解析（单选 / 多选 / 判断），模块用自带出处精确取题；先答后揭、正确项标绿、答错进错题本。
4. **真题模拟考**：全掌握后解锁的整卷只从资料真题库抽，题库不足就提示不足并保留「让 AI 另出一套」的入口，由你决定。
5. **零填写启动**：后端读本机环境变量（`KAOBUDDY_AI_API_KEY` → `DEEPSEEK_API_KEY` → `SILICONFLOW_API_KEY`），前端只拿到「已就绪」，密钥不进浏览器、不落库、不打印。
6. **本地存档**：项目、模块、答题记录、笔记都在浏览器 IndexedDB；关掉页面明天再开还在。

## 按你的处境挑功能

| 我现在… | 该用哪个 |
|---|---|
| 资料一沓，不知道从哪学 | 资料库批量导入 → 计划页生成知识点模块 |
| 某个点怎么都记不住 | 课堂 → 逐题闯关 + 错题本清空重练 |
| 想摸底，看能考多少 | 模拟考（真题整卷，可自定义题型时长，导出 PDF） |
| 明天就考，只想快速过 | 临考速背（背一个斩一个） |
| 感觉有漏洞但说不上哪 | 查漏补缺（按薄弱点出题） |
| 想把碎片时间用起来 | 学习卡片 / 每日计划模式 |

> 之前的 Railway 在线预览因为免费额度用完了，现在不保证能打开。
>
> Windows 用户建议直接下载免安装便携包：解压后双击启动，不用自己装 Python 或 Node。
>
> macOS 免安装包暂时不推荐发布，因为未做 Apple 签名/公证会被系统拦截。Mac 用户先按下面的源码运行或云部署方式使用。

---

## 它解决什么问题

大多数学习工具的假设是你有三个月时间、能每天打开电脑、愿意先花一天整理知识库。复习图书馆的假设刚好相反：**你离考试没几天了，只想把手上乱七八糟的资料快速变成能学的东西。**

具体点说：

- 课件 PDF、教材扫描件、课堂笔记（txt/md/docx）、手写拍照、B 站视频字幕——全都能吃进去。
- AI 从资料里抽**知识点模块**（如「真理的客观性」「均匀带电球壳的电场分布」），每个模块都带 `evidence` 原文依据；你可以自己安排学习计划，或切换日计划模式让 AI 带你学。
- 按知识点模块推进，学完就点完成，圆环形进度条帮助你可视化进度。
- 针对单个知识点讲解、生成学习卡片、出模拟题——不是泛泛的"本章复习"。
- **资料原题闯关**：题库按资料原文的结构化格式解析（单选/多选/判断），模块用它自带的出处（如「自测试卷1 单选10、13，判断64-67」）**精确定位原题**；先答后揭、正确项标绿、答错自动进错题本、可清空重练，笔记和错答刷新后仍在。取不到出处就空着，绝不编题。
- **真题模拟考**：全掌握后解锁的整卷只从资料真题库抽取，题库不足就明说不足，不糊弄。
- 考前生成模拟考，可自定义题型和时长，导出 PDF 打印，也可ai答题。但考虑到ai阅卷不太成熟，所以还有个答案速览模式，可以自行选择。
- 最后的时间切到临考速背模式，背一个斩一个，帮你快速回顾知识点。

---

## 功能

### 连接 AI

**本机环境变量直连（默认，第一次打开什么都不用填）**：后端优先读 `KAOBUDDY_AI_API_KEY`，没有则回退 `DEEPSEEK_API_KEY`（默认 `https://api.deepseek.com` + `deepseek-chat`），再回退 `SILICONFLOW_API_KEY`。前端只探测到「AI 已就绪」，密钥不进浏览器、不落库、不打印。`/api/runtime/config` 只返回就绪状态，不返回密钥。

另外两种模式按需切换：

| 预设 | 模型 |
|---|---|
| DeepSeek（默认） | deepseek-v4 pro/flash |
| Kimi 国内 | kimi-k2.6 |
| Kimi 国际 | kimi-k2.6 |
| OpenAI | gpt-5.5/mini |
| 自定义 | 任意 OpenAI-compatible |

- **BYOK（自带 Key）**：填自己的 API Key，Key 保存在浏览器 localStorage，请求经本地后端转发给 AI 服务商。云部署时请只使用你信任的实例。
- **邀请码（beta）**：有邀请码可先不填 Key，用服务端额度体验，之后再切回自己的 Key。

DeepSeek 没有多模态，默认只能提取文字；资料多时生成会慢，请耐心等。

### 创建考试项目

填科目、考试日期、每天能学多久、目标分数、已知薄弱点。复习图书馆会根据这些信息来排优先级和估时——离考试越近、目标越高，知识点拆分得越细。

### 资料库

支持的格式：

| 格式 | 方式 |
|---|---|
| PDF | 普通导入读取文字层；扫描版从手写图片/PDF 入口分批视觉识别，需要支持视觉的模型 |
| DOCX | 提取正文，mammoth 引擎 |
| RTF | 提取文本 |
| TXT / Markdown | 直接读取 |
| 旧 .doc | best-effort 解析（建议另存为 docx 或 PDF） |
| 手写笔记 | 上传图片或手写 PDF → AI 视觉识别 → 转文字入库 |
| B 站视频 | 粘贴链接 → 自动抓取公开信息和字幕 |

普通文件先在浏览器端解析。调用 AI 时，相关正文会经过复习图书馆后端发送给模型服务商；手写图片和扫描 PDF 的页面图像也会发给视觉模型。PDF 逐页读取，无文字层会提示切换视觉识别，速度取决于页数与设备。

### 知识模块计划

这是复习图书馆的核心。AI 根据你导入的资料，拆出"真理的客观性""高斯定理"这种**带原文依据的知识点**，每个模块带：

- 知识点名称
- 难度（低/中/高）
- 重要程度排名
- 考察内容（"会考什么"）
- 资料来源和证据（"资料里哪句话证明这个知识点存在"）

目标分数 ≥ 90 分时，AI 会按高覆盖率拆分：章节标题、二级标题、定义、机制、算法、典型题型、易错点，一个不落。

### 每日计划

拆分完知识点后，一键生成每日安排。AI 会根据剩余天数、每天可学时间、模块重要程度和难度，把模块均匀分配到每一天。逾期没学的模块自动滚到今天。

两种视图：
- **知识模块**：待学习 / 学习中 / 已学习，看板拖拽排序
- **每日计划**：日历视图，每天学什么一目了然

### 模块学习

点进一个知识点，你可以：

- **看讲解**：AI 用零基础语言讲这个知识点——先从生活直觉开始，再讲定义、原理、解题步骤，最后用资料里的例题演示
- **出模拟题**：围绕这个知识点生成 3 道题，做完后可换一批
- **学习卡片**：互动方式学习知识点。

学完标记完成，进度条自动更新。

### 模拟考

自定义考试时长（5-180 分钟）和题型要求（"选择题 + 简答题，偏计算"），AI 严格按你导入的资料出题，不编造资料里没有的内容。

两种模式：
- **考题模式**：直接出卷子，考完 AI 逐题批改——选择题对答案字母，简答题按得分要点给分，措辞不要求完全一致
- **AI 答题模式**：AI 先自己答一遍（展示它的解题思路），再对照你提交的答案批改

每道题批改结果带标记：✓（正确）、✗（错误）、△（部分得分）。错题自动收入错题本。整份试卷导出成 A4 PDF。

### 临考速背

把知识点压成速背卡片，结构是：核心概念 → 必背要点 → 记忆口诀 → 常见考法 → 易错提醒。适合考前最后一天翻。

### 学习卡片

围绕指定知识点生成 4-6 张卡片，四种类型：

| 类型 | 正面 | 背面 |
|---|---|---|
| concept（概念卡） | "什么是死锁？" | 一句话定义 + 考试要点 |
| mistake（易错卡） | "关于死锁，常见的错误是？" | 易错点解释 |
| exam（考试卡） | 一道简答题 | 参考答案 + 考试答法 |
| quick_memory（速背卡） | "记住死锁四条件" | 精简口诀 |

卡片流式生成——AI 出一张，你立刻就能翻一张。支持手势滑动，左滑不会、右滑会。第一轮筛下来的弱卡自动进入第二轮。

### 错题本

模拟考批改的错题自动入库，手动也能添加。薄弱点独立管理，带严重程度标记，可定期复习。也可以手动添加错题

### 数据管理

项目、资料、计划、模块、错题、模拟考记录和学习进度保存在浏览器 IndexedDB。侧栏或初始化页的「数据备份」可下载 JSON，换设备后导入。默认合并并保留同 ID 的本地记录；选择替换时会先下载当前数据备份，再一次性提交。无效备份或写入失败不会清空原数据。API Key 不包含在备份中。AI 请求的数据流见「连接 AI」。

---

## 怎么用

### Windows 用户：下载免安装包

1. 打开 GitHub Releases：

> **[KaoBuddy Releases](https://github.com/jin-zi-xuan/kaobuddy-pwa/releases)**

2. 下载 `KaoBuddy-Windows.zip`。
3. 解压 zip。
4. 双击 `start-kaobuddy.bat`。
5. 浏览器会自动打开 `http://127.0.0.1:8000`。填自己的 AI API Key，就能开始用。

便携包是本机运行。关闭启动窗口，KaoBuddy 也会停止。

### Mac 用户：源码运行

macOS 现在先不提供免安装一键启动包。原因是没有 Apple Developer ID 签名和公证时，下载包会被 Gatekeeper 拦截。

适合只是自己在电脑上用。第一次会慢一点，因为要装依赖和构建页面。

源码启动需要本机已经装好 Python 3 和 Node.js LTS。脚本会自动装依赖、构建页面、启动服务，并打开 `http://127.0.0.1:8000`。

**Mac**：双击 `open-kaobuddy.command`

如果 macOS 提示不让打开，可以在终端里执行一次：

```bash
chmod +x open-kaobuddy.command
./open-kaobuddy.command
```

### 源码运行（Windows）

如果你是开发者，或者想自己从源码启动，也可以不用 Release 便携包：

**Windows**：双击 `open-kaobuddy.bat`

源码启动需要本机已经装好 Python 3 和 Node.js LTS。脚本会自动装依赖、构建页面、启动服务，并打开 `http://127.0.0.1:8000`。

如果双击后窗口一闪而过，通常是 Python 或 Node.js 没装好。可以在项目文件夹空白处右键，选择“在终端中打开”，然后跑：

```powershell
py -3 --version
node --version
npm --version
open-kaobuddy.bat
```

前三条都能显示版本号，脚本一般就能正常跑。

### 开发者启动

```bash
npm install
npm run dev
```

`npm run dev` 会同时启动 FastAPI 后端和 Vite 前端：
- 后端：`http://127.0.0.1:8000`
- 前端开发页：`http://localhost:5173`

如果只想开前端：

```bash
npm run dev:frontend
```

注意：只开前端时，`8000` 后端必须另外启动，不然测试 API Key 会失败。

### 自己部署到云平台

如果想让手机、平板或者别人也能访问，就需要部署到自己的云平台账号里。项目已经带了 Dockerfile、Fly.io 配置和 Railway 启动配置。

```bash
# Docker
docker build -t kaobuddy .
docker run -p 8080:8080 kaobuddy
```

Railway 也能部署，但需要用你自己的 Railway 账号和额度。更完整的 Fly.io、Cloudflare Tunnel、Railway 步骤见 [DEPLOY.md](DEPLOY.md)。

---

## 技术栈

| 层 | 技术 | 说明 |
|---|---|---|
| 前端框架 | React 19 + TypeScript | 严格模式，全类型覆盖 |
| 构建 | Vite 6 | 输出到 `backend/static/` |
| UI | Motion (framer-motion) + Phosphor Icons | 手势动画 + 图标 |
| PDF | pdfjs-dist（懒加载）+ jspdf + html2canvas | 读取 PDF 文字层，导出 A4 |
| 文档解析 | mammoth + 自研旧 .doc 解析 | DOCX / RTF / .doc |
| 后端框架 | FastAPI + uvicorn | 异步，流式 SSE |
| AI 调用 | httpx + OpenAI-compatible 协议 | 支持所有兼容服务商 |
| 存储 | IndexedDB + localStorage | 浏览器端，零服务端存储 |
| 日志 | 结构化 JSON → stdout | 每行一条，含 request_id + 耗时 + 脱敏 |
| 安全 | CSP 头 + SW 版本控制 + 邀请码验证 | 防 XSS，缓存自动刷新 |
| PWA | Service Worker + Web Manifest | 可添加到主屏幕，离线兜底 |
| 部署 | Docker 多阶段构建 | node:22 构建 → python:3.11 运行 |
| CI/CD | GitHub Actions | push/PR 自动跑全量检查 |

---

## 项目结构

```
.
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI 应用 + 所有路由
│   │   ├── ai_client.py     # AI 调用（chat + stream）
│   │   ├── prompts.py       # System prompt 模板
│   │   ├── schemas.py       # Pydantic 数据模型
│   │   ├── invites.py       # 邀请码系统
│   │   ├── video.py         # B 站视频信息抓取
│   │   └── logging.py       # 结构化 JSON 日志
│   └── static/              # 前端构建产物（Vite 输出）
├── src/
│   ├── App.tsx              # 主应用
│   ├── api.ts               # 前端 API 层
│   ├── storage.ts           # IndexedDB 封装 + 迁移
│   ├── utils.ts             # 工具函数（解析、格式化、计划）
│   ├── fileReaders.ts       # 文件读取（PDF/DOCX/RTF/图片）
│   ├── aiAuth.ts            # AI 认证模式解析
│   ├── inviteState.ts       # 邀请码状态管理
│   ├── generationGuards.ts  # 生成前置守卫
│   ├── pdfExport.ts         # PDF 导出
│   ├── useCardLearning.ts   # 卡片学习 Hook
│   └── components/
│       ├── Common.tsx        # 通用组件（BrandMark / StatusToast / RenderText）
│       └── ErrorBoundary.tsx # 错误边界
├── tests/
│   ├── test_api.py          # 后端测试
│   └── frontend/            # 前端测试
├── public/                  # PWA 资源（sw.js / manifest / 图标）
├── Dockerfile               # 多阶段 Docker 构建
├── fly.toml                 # Fly.io 配置
├── Procfile                 # Railway 配置
├── pyproject.toml           # Python 项目定义
├── requirements.txt         # Python 依赖
├── vite.config.ts           # Vite 配置
├── .github/workflows/ci.yml # CI/CD
└── index.html               # Vite 入口
```

---

## 测试

```bash
# Python
.venv/bin/pytest -q                      # 后端回归测试
python3 -m py_compile backend/app/*.py   # 语法检查

# TypeScript
npx tsc --noEmit                         # 类型检查

# 前端单元测试
npm test # 前端回归测试

# 构建检查
npx vite build                           # 确保能正常打包
```

GitHub Actions 在每次 push 和 PR 时自动跑上面全部。CI 文件见 `.github/workflows/ci.yml`。

---

## 配置

### 环境变量（全部可选）

| 变量 | 用途 | 默认值 |
|---|---|---|
| `PORT` | 服务端口 | 8080（Docker）/ 8000（本地） |
| `ALLOWED_ORIGINS` | CORS 跨域来源（逗号分隔） | `localhost:5173`（本地开发） |
| `KAOBUDDY_ALLOW_PRIVATE_AI` | 设为 `1` 才允许 AI 访问本机/私网；公网部署勿开启，视频导入始终限制公网 | 关闭 |
| `KAOBUDDY_AI_BASE_URL` | 邀请码模式 AI 地址 | 无 |
| `KAOBUDDY_AI_API_KEY` | 邀请码模式 AI Key | 无 |
| `KAOBUDDY_AI_MODEL` | 邀请码模式模型名 | 无 |
| `KAOBUDDY_AI_INPUT_CNY_PER_MILLION` | 邀请码计费：输入单价 | 无 |
| `KAOBUDDY_AI_OUTPUT_CNY_PER_MILLION` | 邀请码计费：输出单价 | 无 |
| `KAOBUDDY_INVITE_CODES` | 初始化新邀请码数据文件时使用的码列表（逗号分隔） | 无 |
| `KAOBUDDY_INVITE_STORE_PATH` | 邀请码数据文件路径 | `work/invites.json` |
| `KAOBUDDY_INVITE_MAX_INPUT_CHARS` | 邀请码请求上限（字符数） | 80000 |
| `KAOBUDDY_INVITE_MAX_TOKENS` | 邀请码请求上限（token） | 6000 |

同源部署 + 用户自带 Key 模式下，以上全部留空即可。

如果 `KAOBUDDY_INVITE_STORE_PATH` 指向的文件已经存在，系统会继续读取里面原有的邀请码；`KAOBUDDY_INVITE_CODES` 只在第一次初始化新文件时使用，真实邀请码不要写进仓库。

---

## 真机截图

> 2026-12 真机实拍，数据来自本地真实书库，非示意图。用隔离浏览器创建项目并导入「马原自测卷 1-3」后逐页拍摄，用完已删除该浏览器副本。

| 零填写建项目 | 工作台 | 资料导入 |
|---|---|---|
| ![零填写建项目](docs/screenshots/01-project-setup-2026-12.png) | ![工作台](docs/screenshots/02-workbench-2026-12.png) | ![资料导入](docs/screenshots/03-materials-2026-12.png) |

| 知识模块计划 | 资料原题闯关 | 提交即判分 |
|---|---|---|
| ![知识模块计划](docs/screenshots/04-plan-2026-12.png) | ![资料原题闯关](docs/screenshots/05-challenge-2026-12.png) | ![提交判分](docs/screenshots/06-judged-2026-12.png) |

| 答错进错题本 | 整卷只抽真题 |
|---|---|
| ![错题本](docs/screenshots/07-wrongbook-2026-12.png) | ![真题整卷](docs/screenshots/08-mock-exam-2026-12.png) |

第三组两张是「它凭什么不一样」的证据：左图那道题故意选错，页面立刻给出「正确答案 C / 你选了 A」，并把题记进「错题本 · 1 题」；右图整卷写明「只从已导入资料的真题库组卷，共 30 题。题库不足时不会编造题目」，每道题下面都标着来源与「资料原题」。

---

## 优点与局限（照实说）

### 优点

- **真闭环，不只讲**：讲 → 练 → 判分 → 错题 → 重练 → 真题模拟考，每一环都接得上。闯关选项来自资料原题，答案在答题前不下发。
- **不编题**：题库取不到出处就留空，模拟卷只从资料真题抽。库里不够会明说，不会现编一套看起来像模像样的假题糊弄你。
- **知识点带依据**：AI 拆出的每个模块都附 `evidence` 原文；即使生成结果被 token 上限截断，前端也会逐段抢救已闭合的知识点，不会因为末尾缺个括号就全丢。
- **第一次真的不用填**：本机已有 `DEEPSEEK_API_KEY` / `SILICONFLOW_API_KEY` 时，后端直接读环境变量，浏览器里看不到密钥、也不落库。
- **数据在自己手里**：不注册、不上传云端账号；资料、项目、笔记、错答都在本地。

### 局限（别指望它做这些）

- **依赖本机服务**：默认 `127.0.0.1:8000`，Python 服务没起就全站不可用；它不是一个能直接双击打开的纯静态网页。
- **生成慢**：90KB 的资料拆一次计划要几分钟，取决于模型和资料体量。没有进度百分比，只有状态提示。
- **解析吃格式**：题库解析按本仓库约定的卷面格式（`**N. [单选]**` + `- A.` + `- **答案：X**`）写；格式差别大的卷子可能解析不出题，此时闯关页会空着。
- **AI 会犯错**：模块标题偶尔混进「做多选题55、57」这类练习指令（已加窄判据过滤，但不保证覆盖所有写法）；AI 讲解也要自己核对原文。
- **没有账号与云同步**：换设备、清浏览器数据就没了；要做多设备同步得自己搭后端。
- **不适合长期精读**：这是临考工具，不是通用笔记软件。要做「导入一本书 → 整本分析 → 导图＋题型索引」那种整理，用同系列的 [tiandao-mindmap](https://github.com/huanweide/tiandao-mindmap)；要长期间隔重复，用 Anki 更合适。

---

## 一些边界

- 不做账号系统、不做云同步、不搞付费。你的资料是你自己的，全在浏览器里。
- 自带 Key 模式下 Key 存 localStorage，AI 请求通过本地后端转发；本机环境变量模式下 Key 只在服务端内存里，不进浏览器。自行云部署时资料和请求会经过你的服务器，请保护部署环境。
- B 站视频只抓公开页面信息和字幕（best-effort），不下载视频、不需要登录。
- 手写入口对 PDF 每页做视觉识别，最多每批 6 页。DeepSeek 不支持视觉识别时会提示更换模型。
- 首次联网加载、离线资源准备完成后可离线查看已存资料。AI 生成需要网络。发现新版会提示刷新，不会强制打断学习。
- 旧版 `.doc` 没有可靠的浏览器端解析器。建议用 Word/WPS 另存为 `.docx` 或 PDF，省心很多。
- 这是一个**备考工具**，不是通用笔记软件。不要期望它做思维导图、间隔重复（Anki 那种）或者协同编辑——这些事情有其他更好的工具做。

---

## 许可

MIT
