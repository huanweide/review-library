# 阶段零外部学习 · 复习资料图书馆 maxloop 2026-11-30

> 纪律：开工前先搜同类/公开资料，不许闭门造车。至少三组查询（中文功能侧 / GitHub 开源实现 / 英文 best practice），拿两份基准（功能清单 + 结构），落对照表（基准有什么 / 我们有什么 / 缺什么），含「未找到」清单。
> 本轮不因对标就加功能——只用来定位「承诺与实现分叉 / 入口不可达 / 数据静默丢失」的真问题。

## 一、三组查询

| # | 侧 | 查询 | 主要来源 |
|---|---|---|---|
| 1 | 英文 SRS | `Anki local-first spaced repetition open source GitHub features architecture 2025` | ankitects/anki、open-spaced-repetition/fsrs4anki、Mnemosyne |
| 2 | 中文功能侧 | `间隔重复 学习卡片 本地优先 开源项目 中文 知识管理 错题本 功能对比` | nibomo 六款 FOSS 横评、cnotely Anki 替代、GitCode awesome-fsrs 12 款横评 |
| 3 | 英文 local-first 知识库 | `GitHub local-first knowledge management app markdown offline search images dedup best practices 2025` | SiYuan、Joplin(52.4k★)、Trilium(37k★)、ZenDown、Looksyk |

## 二、功能基准（外部有什么）

| 能力 | 外部基准做法 | 代表项目 |
|---|---|---|
| ① 可解释调度 | FSRS/FSRS-6，调度器与 optimizer 分离，用复习历史拟合个人参数；SM-2 被视为旧式 | fsrs4anki、Word2Sentence(fs-rs) |
| ② 全文检索 | SQLite FTS / BM25 / 块 ID 索引；Looksyk 声称千级笔记秒级扫描；SiYuan 10 万块后延迟上升需分库 | ZenDown、SiYuan、Looksyk |
| ③ 卡片与来源同源 | 从 PDF/图片/网页直接生成卡片；卡片带来源锚点；图与题绑定 | Deckbase、RemNote、Mochi |
| ④ 多端同步 | 官方 E2EE 或自托管同步服务器，云服务也读不到笔记 | Joplin、AnkiWeb、SiYuan |
| ⑤ 语义自动关联 | 本地 embedding 自动列相似笔记、自动聚类，省去手动双链 | ZenDown（本地 ML） |
| ⑥ 数据主权 | 本地 Markdown / 本地 DB、无账号可离线跑、完整导入导出 | Joplin、Trilium、Mnemosyne |

## 三、结构基准（外部怎么组织）

- **Anki 三层**：Rust `rslib`（调度/DB/媒体，性能敏感）→ Python `pylib`（API/插件）→ Qt `aqt` + TS Web UI。核心与界面分离，调度算法不进 UI。
- **ZenDown 单二进制**：Go + Svelte5，本地 embedding 常驻，语义检索与自动聚类是内置能力而非插件。
- **SiYuan 块模型**：内容切块 → 块 ID → SQLite 索引 → 双链/搜索/图谱共用一套块数据。
- **我们的结构**：`core/`（13 模块，唯一真源）+ 五入口（workbench / server / Electron / DSH 插件 / 专家形态）薄适配。与 Anki 的「核心与界面分离」同构；缺的是「调度算法独立成可替换模块」。

## 四、对照表（基准 / 我们 / 缺什么 / 该不该补）

| 能力 | 外部基准 | 我们现状（逐字符锚点） | 缺什么 | 本轮决定 |
|---|---|---|---|---|
| ① 可解释调度 | FSRS + optimizer | `README.md` 明确写「四档自评的简单 SRS，不是官方 17 权重 FSRS，无 ML 权重拟合」 | 个人参数拟合 | **不补**：已知取舍，冒充 Anki 是红线；且非「承诺与实现分叉」 |
| ② 全文检索 | FTS/BM25 | `README.md` 已知限制「顺序扫描无倒排索引，书多会慢」 | 倒排索引 | **不补**：已知取舍；但需查「搜索截断是否诚实提示」（功能性自查六点已有判据） |
| ③ 卡片与来源同源 | PDF/图直接生卡、来源锚点 | `core/images.js` 取 OOXML 原始字节按 SHA 去重；`README` 承诺「图跟题走」 | PDF 内嵌图抽取 | **查**：PDF 抽图不支持是已知边界，但 `study-import.mjs` 铺 study 时是否如实告知？有无静默无图？ |
| ④ 多端同步 | E2EE / 自托管 | 本地优先、密钥只 sessionStorage、无云 | 同步 | **不补**：核心定位是本地零云 |
| ⑤ 语义关联 | 本地 embedding 自动聚类 | 记忆系统选「专名精确匹配」，明确不上 embedding | 向量检索 | **不补**：专名精确匹配更准，是主动取舍 |
| ⑥ 数据主权 | 本地文件、完整导入导出 | `library/` 本地、备份白名单、回收站恢复 | — | **查**：备份是否覆盖新增的 `skills/` 与 study 目录？有无静默漏备 |

## 五、本轮真问题候选（待外部判据证实，不是结论）

1. **study-buddy 移植的入口可达性**：`skills/study-buddy/SKILL.md` 引用 7 个 Python 脚本与 21 个 references，但 `study-import.mjs` 只铺了 3 类文件；要查「workflow 声明的输入路径在 study 目录里是否真存在」（对应 maxloop 最贵教训：单测绿≠用户路径通）。
2. **备份白名单是否覆盖新资产**：备份白名单此前补过 `visionModel/deepDive/tickEveryRounds`；本轮新增 `skills/`、`study/`、K12 题图夹具，查 `lib/backup.js` 是否把它们排除在备份外（静默漏备＝数据丢失）。
3. **README 新承诺的可达性**：README 给了 `node scripts/study-import.mjs ... --course ...` 命令，查该命令在干净 clone（无 `library/`、无环境变量）下是否真跑通，还是只有作者本机路径能跑。

## 六、未找到（诚实清单）

- 未找到「复习资料图书馆」同类**中文**项目直接对标（本地整书 LLM 分析 + 导图 + 题卡 + 四档 SRS + DSH 插件五入口同构）；外部最接近的是 RemNote/Mochi（笔记+卡一体）与 study-buddy（保过线工作流），但没有整书结构化这一层。
- 未找到已发表的、针对「整书 analysis 输出质量」的公开基准数据集；本轮只能行为级判别，不能引外部指标。
- 未验证在线预览站与 Releases 下载（沙箱网络限制），只做仓库内一致性核对。

---

## 七、外部判据有效性审查（本轮实测，防止假红）

maxloop 铁律：判据本身可能失真。本轮连续三次「干净 clone 测试红」最终证明都是**判据假红**，不是项目缺陷：

| 轮次 | 现象 | 根因 | 判定 |
|---|---|---|---|
| 1 | 导 PDF 报「目标不存在」 | 微信临时目录的 PDF 已被清理，只剩 jpg | 判据环境失效，非代码缺陷 |
| 2 | clone 27/30（H1–H5 + core + store EPERM） | clone 后**没跑 `npm ci`**，pdf-parse 未安装（本地 1.1.1） | 判据环境失效，非代码缺陷 |
| 3 | clone 28/30（store EPERM） | Windows 临时目录 `rename` 到 `.trash` 权限竞争（并行测试/杀软） | 环境 flaky，单跑 25/0、本地 25/0 |

**第四判（完整环境 + 独占）**：`npm ci` 后 pdf-parse 1.1.1，三套件单跑全绿，全量 **30/30**。结论：项目测试门禁在干净 clone 下可用；前三红不作为缺陷计入。

## 八、真缺陷收敛（1 条，已修）

| # | 真问题 | A 出错点 | B 根因 | 必要性 |
|---|---|---|---|---|
| 1 | 备份→恢复后「图片裁剪增强」开关静默回默认，界面却称「设置已一并还原」 | `lib/backup.js:25-26` `SETTINGS_KEYS` 缺 `visionEnabled`；生产端 `renderer/js/settings.js:193` `exportable()` 导出它 | 设置字段集在「前端 DEFAULTS / exportable / 备份白名单 / 恢复端 DEFAULTS」多处各写一份，无契约测试，加字段漏一处就静默丢 | 高：用户勾选的看图开关恢复后失效，且误导性提示「已还原」；修法最小（白名单补 1 项 + 判别测试从前端源码抽字段集防回归） |

**打回（N 关不过）**：把三处字段集重构成单一真源——跨 renderer/server 边界改动大，本轮只修真丢的字段并用契约测试锁死未来遗漏，不为「架构更优雅」扩大改动面。

**废弃（符号核销无锚点）**：子代理报的「备份白名单与前端 exportable 脱节（visionEnabled）」方向对但描述不准——实际缺的是 `visionEnabled` 不是 `visionModel`；「`settings.json` 不写回」经查前端 `extra-ui.js:318` 确有 `Settings.applyImported` 写回，不是缺陷；白名单里的 `engine/tickEveryRounds/dedupeThreshold` 等是生产端从不写入的冗余键，无害。

## 九、验证

- 判别测试 `test/settings-roundtrip.test.js`：baseline **16 pass / 2 fail** → candidate **18 pass / 0 fail**。
- 全量 `npm test`：修后见 Oracle Gate 输出（预期 31/31，新增套件自动进 run-tests 遍历）。
