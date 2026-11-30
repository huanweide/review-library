# test/fixtures —— 不可修改的历史快照

## images-sample.pptx / images-sample.docx

- **来源**：已归档旧书 `library/books/b_801c90e933dc` 的 `最终考试包.pptx` 与对应答案
  docx，同字节固化为夹具。pptx 于 2026-11-29 补齐（此前测试硬编码作者本机
  `PROCESS/ppt/` 路径，该文件被 .gitignore 排除，干净 clone 永远 exit 2）。
- **用途**：`test/images.test.js` 的判别样本。pptx slide7 内嵌 2 张 PNG
  （`ppt/slides/media/image{1,2}.png`），docx 里是同一对原图（图注在图片后一段）。
- **SHA 校验**：两文件抽出的图片 SHA 完全一致，排序后为
  `77d39a7bd89f1f1455b6c970721b268ec62afa9864d49841ce97b44a401921e0` /
  `f7cf3c7726f8a85455a58442ec0942a110d8c3d2446e8d954020769466804d10`。
- **纪律**：不要修改、不要重新导出、不要格式化。改动会让跨格式去重判据
  （A1–A5 / B3 / C1–C6）失去意义。

## dsh-index-legacy.js

- **来源**：commit `5a150cd`（`feat(reqs): 语义重点识别 + 全篇幅自动整理…`）的
  `plugins/dsh-review-analysis/index.js`，字节原样，未做任何改写。
- **用途**：`tools/check-dsh-adapt.mjs` 的 [A] 组 baseline。
  判别要有分辨力，就必须能证明「旧版确实没有这些能力」。
- **为什么不用 `git show HEAD:...`**：HEAD 会随提交前移。2026-11-22 把 DSH 适配提交进
  HEAD 之后，脚本取到的"旧版"其实就是新版，A1–A4 四条对照断言集体假红（实测踩到）。
  固化夹具后，baseline 是历史事实的拷贝，不受任何后续提交影响。
- **纪律**：这个文件**不要更新、不要格式化、不要补注释**。
  它一旦被改，[A] 组的证明力就没了。要换 baseline，请从 git 历史另取一个新文件并说明原因。
