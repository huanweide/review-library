# study-buddy 移植说明（review-library 集成版）

## 来源

- 上游：`https://github.com/Liunian06/study-buddy`，版本 `3.13.0`（SKILL.md front-matter）
- 移植日期：2026-11-30
- 移植方式：整目录复制 `skills/study-buddy/`（70 文件），保留 workflows / references / templates / scripts 原结构
- 上游前身：`Liunian06/ko-lesson`（756 star），本仓不另存，需要时按 README 指路

## 改了什么（4 处，均为必要）

| 改动 | 为什么 |
|---|---|
| 删除 `assets/qrcode/` | 内含作者赞赏码、微信/群二维码，不是本仓资产，留着会误导使用者 |
| PDF 导入改走本仓本地抽取 | 上游 `ocr_cli.py` 默认调百度 Paddle / SoMark OXR / MinerU，全部要 API key。本仓 `core/extract.js` 用 pdf-parse 本地解析，零 key、带 `[[PAGE:N]]` 真页码锚点（见 `scripts/study-import.mjs`） |
| 数据目录映射到 `library/books/<bookId>/study/` | 上游约定 `<工作目录>/study-buddy-data/`。本仓已有书架体系，课程数据挂在对应 book 下，避免两套书架 |
| 关闭自动更新 | 上游 `check_update.py` 会检测并拉取 `Liunian06/study-buddy` 新版，覆盖本仓改过的文件。集成版不跟随上游，升级需人工比对 |

## 数据目录契约（映射后）

```
library/books/<bookId>/                  # review-library 的书
└── study/                               # study-buddy 的课程目录
    ├── 原始资料/                         # 用户原件，只读不改
    ├── 课程资料/                         # 整理后的副本（study-import.mjs 写入）
    ├── 草稿/                            # 组装稿（workflows/organize-materials.md 读这里）
    ├── 讲义/                            # 讲义 NN_知识点.md
    ├── 错题本.md
    ├── 课程信息.md
    ├── 讲义目录.md
    └── manifest.json                    # 资料序号 / 类型 / 路径 / 处理状态
```

## PDF 导入怎么用

```bash
# 单份 PDF 导入到指定课程（不存在则建课）
node scripts/study-import.mjs "C:/path/to/作业.pdf" --course "大学物理B-2"

# 批量导入一个目录
node scripts/study-import.mjs "C:/path/to/资料/" --course "大学物理B-2"

# 只入库不铺 study 结构
node scripts/study-import.mjs "C:/path/to/作业.pdf" --course "大学物理B-2" --no-study
```

产出三件：

1. `course 资料/<文件名>.md` —— 带 `【P.N】` 页锚点的纯文本，供 references/material-processing.md 做知识结构重排
2. `草稿/<文件名>.组装稿.md` —— 加上来源头（文件名 / 页数 / 字数 / 抽取方式），供讲义生成
3. `manifest.json` 追加一行 —— 记录序号、类型、路径、状态

## 已知边界（不假装支持）

- **PDF 抽图**：`core/images.js` 只实现了 pptx / docx 的 OOXML 抽图。PDF 内嵌图片**当前不进图片库**，`study-import.mjs` 会如实标注「PDF 抽图不支持」而不是返回 0 张冒充成功。需要题图时用外部 pdf 工具的 `--image-dir` 另提，再把图片路径写进讲义。
- **扫描件 PDF**：pdf-parse 无 OCR，纯扫描页会得到空文本。`study-import.mjs` 检测到正文过短会明确报错，提示改用 OCR（上游 `ocr_cli.py` 或本机 PaddleOCR/Tesseract）。
- **LaTeX 编译**：`scripts/compile_tex.py` 需要本机 MiKTeX / MacTeX / TeX Live，未安装时只产出 `.tex` 源文件。
- **Office 转换**：`scripts/office_compat.py` 依赖本机 Office COM / WPS COM / LibreOffice，三者都没有时转换会失败并报明确错误。

## 与 review-library 原有能力的分工

| 能力 | 用谁 | 说明 |
|---|---|---|
| 书架 / 导图 / 题卡 / SRS / 考点包 | review-library `core/` | study-buddy 没有这些，不重复实现 |
| 课程资料整理成讲义 | study-buddy `workflows/organize-materials.md` | 它的「知识结构重排 + 考点信号」比本仓的通用分析更贴课程 |
| 讲解风格（教科书/苏格拉底/故事） | study-buddy `references/styles/` | 本仓没有风格层，这是移植的主要收益 |
| 错题本 / 速通计划 / 考试提纲 | study-buddy `references/exam-cramming.md`、`exam-notes.md` | 本仓有 SRS 但没有「按考试规则产出提纲」 |
| PDF / docx / pptx 解析 | review-library `core/extract.js` | 本地零 key，优先用它 |

## 上游文档的阅读顺序

1. `SKILL.md` —— 路由表，先看自己要办的事走哪个 workflow
2. `workflows/<对应>.md` —— 该任务的详细步骤
3. `references/<对应>.md` —— 该步骤的细则
4. `assets/templates/<对应>.template.md` —— 产出骨架

不要一次性全读，按 workflow 引用的层级按需读。
