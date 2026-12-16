<p align="center">
  <img src="../../skills/adr-toolkit/assets/bookmark.png" width="112" height="112" alt="" />
</p>
<h1 align="center">ADR Toolkit</h1>
<p align="center"><strong>用 Markdown 记录决策理由，追溯相关文档和依据。</strong></p>
<p align="center"><a href="#快速上手">快速上手</a> &nbsp; · &nbsp; <a href="#安装-electron">安装 Electron</a> &nbsp; · &nbsp; <a href="#界面指南">界面指南</a> &nbsp; · &nbsp; <a href="#安装">安装技能</a></p>

<p align="center"><a href="../../README.md">English</a> &nbsp; · &nbsp; <a href="README.ko.md">한국어</a> &nbsp; · &nbsp; <a href="README.ja.md">日本語</a> &nbsp; · &nbsp; <a href="README.zh.md">简体中文</a> &nbsp; · &nbsp; <a href="README.fr.md">Français</a> &nbsp; · &nbsp; <a href="README.es.md">Español</a> &nbsp; · &nbsp; <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://github.com/SHcommit/ADR-toolkit/releases/tag/v1.1.2"><img src="https://img.shields.io/badge/release-v1.1.2-0b8fd3?style=flat" alt="Release: v1.1.2" /></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-3776ab?style=flat" alt="Python: 3.10+" />
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-55aa00?style=flat" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/ADR_locales-8-7a2cb8?style=flat" alt="ADR locales: 8" />
  <img src="https://img.shields.io/badge/README_languages-7-0b8f3a?style=flat" alt="README languages: 7" />
</p>

ADR Toolkit 是面向 agent 的 Architecture Decision Record 工具。它会先检查
仓库和已有决策，再提出问题；用经过人工确认的 MADR 记录新决策；并把 diff
与 Accepted ADR 中的 `constraints:` 规则进行比较，报告结构性冲突。

> ADR Toolkit 已从 [SHcommit/ADR-toolkit](https://github.com/SHcommit/ADR-toolkit) 迁移至 [adr-toolkit/ADR-toolkit](https://github.com/adr-toolkit/ADR-toolkit)。原链接会自动跳转至此。[查看 @SHcommit 的提交记录](https://github.com/adr-toolkit/ADR-toolkit/commits/master/?author=SHcommit)

## ADR Observatory · 下载

**[Mac (Apple Silicon)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-arm64.dmg)** · **[Mac (Intel)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-x64.dmg)** · **[Windows (x64)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-Windows-x64.exe)**

[v1.1.2 · SHA-256](https://github.com/adr-toolkit/adr-observatory-downloads/releases/tag/v1.1.2) · 预览版 · macOS 未公证，Windows 未签名

### 浏览 5,001 份文档

在 macOS 应用中打开虚构项目 Northstar，查看 5,000 份 Markdown 和 1 份 PDF 的状态卡片，并按决策日期查看月度分布。

![浏览 5,001 份文档](../images/demo-home.png)

### 搜索决策依据

搜索 `idempotency key`，找到 3 份 Markdown 和 1 份 PDF。打开支付重试文档，直接跳转到解释如何避免重复扣款的段落。

![搜索决策依据](../images/demo-search.png)

<details>
<summary>按模块浏览</summary>

在 Modules 中比较支付和订单模块。连线表示跨模块的显式引用。

![按模块浏览](../images/demo-modules.png)

</details>

<details>
<summary>追溯关联证据</summary>

点击 Related decisions 查看与 ADR-0001 直接关联的 6 份文档，包括支付测试报告。

![追溯关联证据](../images/demo-links.png)

</details>

<details>
<summary>打开 PDF 搜索结果</summary>

搜索 `original charge ID`，直达报告第 2 页，查看 3 次请求只扣款 1 次的示例。

![打开 PDF 搜索结果](../images/demo-pdf.png)

</details>

## 快速上手

启动后打开 [docs/decisions](../decisions/)，搜索 [ADR-0001](../decisions/0001-record-architecture-decisions.md)。阅读文档无需 AI 账号或技能。

请助手查找 ADR 目录，初始化前列出将要创建的文件。让它根据代码起草支付重试采用指数退避的原因、备选方案、缺点和相关 ADR。核对主题 `retries` 和负责模块 `payments`，批准保存后检查 Git 差异及已采纳的约束。

## 安装 Electron

[下载 macOS 或 Windows 版 ADR Observatory](https://github.com/adr-toolkit/adr-observatory-downloads/releases)。无需安装技能、Node.js 或 Python，也无需 AI 账号。校验文件并安装后，选择 **Open project**。

## 界面指南

**Settings → Language** · 界面支持英语和韩语。点击 **?** 可重新查看入门引导。

|界面|操作|
|---|---|
| **Open project** | 自动识别项目的 ADR 目录，或直接为指定文件夹建立索引。单独打开文件仅供预览。 |
| **Home · Activity** | 按状态筛选。采纳满 365 天的文档会被标为待复核。切换最近 12 个月、30 天或按星期分组，点击柱形查看决策日期或本地 Git 变更对应的文档。 |
| **Decision map** | 主题依据 `tags`，模块依据 `module` 或文件夹，连线表示显式引用。点击分组进入，按 Esc 返回。 |
| **Search · Document** | 按 ID 或正文搜索，按状态和文件夹筛选，跳转到段落或 PDF 页面。纯图片 PDF 无法搜索正文。编辑或移动会改变 Markdown 原件，PDF 只读。 |
| **Local diagnostics** | 地图下方显示索引耗时、队列、失败记录和首次搜索后的延迟。本地索引保存正文。切换分支后请刷新；若保存后只有索引失败，仅重试索引。 |

目录优先级 — `--dir` → `ADR_DIR` → `.adr-toolkit.json` (`adr_dir`) → `docs/decisions`.

搜索需要同时满足两个条件，相关文档只需满足其一。请在预览中核对路径、元数据和引用。

```sh
python skills/adr-toolkit/scripts/adr.py search --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py related --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py create --input draft.json --dry-run
```

## 功能

| Operation | 说明 |
|---|---|
| **INIT** | 初始化 `docs/decisions/`、模板和 ADR-0001。 |
| **DISCOVER** | 从 manifest、代码和 git history 中发现未记录的历史决策，并生成可审阅的 ADR 草稿。 |
| **RECORD** | 记录新的决策。先检查代码，只对无法确认的信息最多提出 3 个问题。 |
| **CHECK** | 将 diff 与 Accepted ADR 的 `constraints:` 比较，并报告 Related / Review required / Verified violation / No applicable constraint。 |

## 安装

`skills/adr-toolkit/` 是自包含包。将它复制或 symlink 到你的 harness 查找
skills 的位置，然后按照对应的 adapter README 操作。

| Harness | Install |
|---|---|
| Claude Code | [`.claude-plugin/`](../../.claude-plugin/) |
| Codex CLI | [`adapters/codex/README.md`](../../adapters/codex/README.md) |
| Gemini CLI | [`adapters/gemini-cli/README.md`](../../adapters/gemini-cli/README.md) |
| Antigravity CLI | [`adapters/antigravity/README.md`](../../adapters/antigravity/README.md) |
| Cline CLI | [`adapters/cline/README.md`](../../adapters/cline/README.md) |
| Generic | [`adapters/generic/README.md`](../../adapters/generic/README.md) |

没有 AI harness 时也可以使用 interactive CLI。

```bash
python skills/adr-toolkit/scripts/adr.py create --interactive --json
```

## 语言和仓库配置

确定性生成的文本支持 8 个 locale:
`en`, `ko`, `ja`, `zh`, `fr`, `es`, `de`, `pt-BR`。

```bash
python skills/adr-toolkit/scripts/adr.py init --locale zh --dir docs/decisions --json
```

该命令会在仓库根目录创建 `.adr-toolkit.json`。之后的命令会使用仓库默认
locale。显式 `--locale` 参数只会覆盖当前一次操作。

## 范围

- 使用 MADR 4.x 格式，不创建新的标准。
- CHECK 只评估可由 `constraints:` 块表达的结构性证据。
- INIT、CREATE 和 INDEX 的确定性输出支持 8 个 locale。
- MVP 之后的工作记录在 [`project-roadmap.md`](../../project-roadmap.md)。

## 贡献

请先阅读 [`AGENTS.md`](../../AGENTS.md)。其中包含本仓库的通用工作规则和分支策略。

## 许可证

[MIT](../../LICENSE)
