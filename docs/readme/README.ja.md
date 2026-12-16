<p align="center">
  <img src="../../skills/adr-toolkit/assets/bookmark.png" width="112" height="112" alt="" />
</p>
<h1 align="center">ADR Toolkit</h1>
<p align="center"><strong>決定の理由を Markdown に残し、関連する文書と根拠をたどれます。</strong></p>
<p align="center"><a href="#使い方">使い方</a> &nbsp; · &nbsp; <a href="#electron-の導入">Electron の導入</a> &nbsp; · &nbsp; <a href="#画面ガイド">画面ガイド</a> &nbsp; · &nbsp; <a href="#インストール">スキルの導入</a></p>

<p align="center"><a href="../../README.md">English</a> &nbsp; · &nbsp; <a href="README.ko.md">한국어</a> &nbsp; · &nbsp; <a href="README.ja.md">日本語</a> &nbsp; · &nbsp; <a href="README.zh.md">简体中文</a> &nbsp; · &nbsp; <a href="README.fr.md">Français</a> &nbsp; · &nbsp; <a href="README.es.md">Español</a> &nbsp; · &nbsp; <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://github.com/SHcommit/ADR-toolkit/releases/tag/v1.1.2"><img src="https://img.shields.io/badge/release-v1.1.2-0b8fd3?style=flat" alt="Release: v1.1.2" /></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-3776ab?style=flat" alt="Python: 3.10+" />
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-55aa00?style=flat" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/ADR_locales-8-7a2cb8?style=flat" alt="ADR locales: 8" />
  <img src="https://img.shields.io/badge/README_languages-7-0b8f3a?style=flat" alt="README languages: 7" />
</p>

ADR Toolkit は agent-native な Architecture Decision Record ツールです。
リポジトリと既存の決定を先に調べ、必要な質問を行い、承認済みの MADR として
新しい決定を記録します。また Accepted ADR の `constraints:` と diff を照合し、
構造的な衝突を確認します。

> ADR Toolkit は [SHcommit/ADR-toolkit](https://github.com/SHcommit/ADR-toolkit) から [adr-toolkit/ADR-toolkit](https://github.com/adr-toolkit/ADR-toolkit) に移転しました。旧リンクからもアクセスできます。[@SHcommit のコミット履歴](https://github.com/adr-toolkit/ADR-toolkit/commits/master/?author=SHcommit)

## ADR Observatory · ダウンロード

**[Mac (Apple Silicon)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-arm64.dmg)** · **[Mac (Intel)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-x64.dmg)** · **[Windows (x64)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-Windows-x64.exe)**

[v1.1.2 · SHA-256](https://github.com/adr-toolkit/adr-observatory-downloads/releases/tag/v1.1.2) · プレビュー版 · macOS 未公証、Windows 未署名

### 5,001 件の文書を一覧する

macOS 版アプリで架空のプロジェクト Northstar を開きました。Markdown 5,000 件と PDF 1 件の状態をカードで、決定日ごとの月別分布を棒グラフで確認できます。

![5,001 件の文書を一覧する](../images/demo-home.png)

### 本文から決定の理由を探す

`idempotency key` を検索すると Markdown 3 件と PDF 1 件が見つかります。決済の再試行に関する文書を開くと、二重請求を防ぐ方法を説明した段落に移動します。

![本文から決定の理由を探す](../images/demo-search.png)

<details>
<summary>モジュール別に見る</summary>

Modules で決済と注文を比較します。線はモジュール間の明示的な参照です。

![モジュール別に見る](../images/demo-modules.png)

</details>

<details>
<summary>根拠をたどる</summary>

Related decisions にはテスト報告書を含む ADR-0001 の直接の関連文書 6 件が表示されます。

![根拠をたどる](../images/demo-links.png)

</details>

<details>
<summary>PDF の該当ページを開く</summary>

`original charge ID` で報告書の 2 ページ目を開き、3 回の要求に対して請求が 1 回だったことを確認します。

![PDF の該当ページを開く](../images/demo-pdf.png)

</details>

## 使い方

起動後に [docs/decisions](../decisions/) を開き、[ADR-0001](../decisions/0001-record-architecture-decisions.md) を検索します。閲覧に AI アカウントやスキルは不要です。

エージェントに保存先を確認し、初期化前に作成予定のファイルを提示するよう依頼します。決済の再試行で指数バックオフを選んだ理由、代替案、欠点、関連 ADR を含む草案を作成します。トピック `retries` と担当モジュール `payments` を確認して保存を承認し、Git の差分と採択済みのルールを照合します。

## Electron の導入

[macOS・Windows 版 ADR Observatory](https://github.com/adr-toolkit/adr-observatory-downloads/releases) をダウンロードします。スキル、AI アカウント、Node.js、Python は不要です。ファイルを検証し、インストール後に **Open project** を選択します。

## 画面ガイド

**Settings → Language** · 表示言語は英語と韓国語です。**?** で初回ガイドを再表示できます。

|画面|操作|
|---|---|
| **Open project** | プロジェクトの ADR 保存先を自動検出するか、指定フォルダーを索引化します。単一ファイルはプレビューのみです。 |
| **Home · Activity** | 状態で絞り込みます。採択後 365 日を経た文書は見直し候補です。12 か月、30 日、曜日別に切り替え、棒を押すと決定日やローカル Git の変更に対応する文書を表示します。 |
| **Decision map** | トピックは `tags`、モジュールは `module` またはフォルダー、リンクは明示的な参照に基づきます。グループを開き、Esc で戻ります。 |
| **Search · Document** | ID や本文を検索し、状態とフォルダーで絞り込んで段落や PDF ページに移動します。画像だけの PDF は本文検索できません。Markdown の編集と移動は原本に反映され、PDF は読み取り専用です。 |
| **Local diagnostics** | マップ下に索引時間、待ち行列、失敗、初回検索後の応答時間を表示します。ローカル索引に本文が保存されます。ブランチ変更後は更新し、保存後に索引化だけが失敗した場合は索引化のみ再試行します。 |

保存先の優先順位 — `--dir` → `ADR_DIR` → `.adr-toolkit.json` (`adr_dir`) → `docs/decisions`.

検索は両条件、関連候補はどちらかの条件に一致します。プレビューでパス、メタデータ、参照先を確認します。

```sh
python skills/adr-toolkit/scripts/adr.py search --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py related --module payments --keyword retry
python skills/adr-toolkit/scripts/adr.py create --input draft.json --dry-run
```

## 機能

| Operation | 説明 |
|---|---|
| **INIT** | `docs/decisions/`、テンプレート、ADR-0001 を初期化します。 |
| **DISCOVER** | manifest、コード、git history から未記録の過去決定を探し、承認対象の ADR 草案を作ります。 |
| **RECORD** | 新しい決定を記録します。先にコードを調べ、不足情報だけを最大 3 問質問します。 |
| **CHECK** | diff を Accepted ADR の `constraints:` と照合し、Related / Review required / Verified violation / No applicable constraint を報告します。 |

## インストール

`skills/adr-toolkit/` は自己完結型パッケージです。利用する harness が
skill を探す場所へコピーまたは symlink し、対応する adapter README に従ってください。

| Harness | Install |
|---|---|
| Claude Code | [`.claude-plugin/`](../../.claude-plugin/) |
| Codex CLI | [`adapters/codex/README.md`](../../adapters/codex/README.md) |
| Gemini CLI | [`adapters/gemini-cli/README.md`](../../adapters/gemini-cli/README.md) |
| Antigravity CLI | [`adapters/antigravity/README.md`](../../adapters/antigravity/README.md) |
| Cline CLI | [`adapters/cline/README.md`](../../adapters/cline/README.md) |
| Generic | [`adapters/generic/README.md`](../../adapters/generic/README.md) |

AI harness がなくても interactive CLI を利用できます。

```bash
python skills/adr-toolkit/scripts/adr.py create --interactive --json
```

## 言語とリポジトリ設定

決定的に生成されるテキストは 8 つの locale をサポートします:
`en`, `ko`, `ja`, `zh`, `fr`, `es`, `de`, `pt-BR`.

```bash
python skills/adr-toolkit/scripts/adr.py init --locale ja --dir docs/decisions --json
```

このコマンドはリポジトリルートに `.adr-toolkit.json` を作成します。以降の
コマンドはリポジトリ既定の locale を使います。明示的な `--locale` は
その 1 回の実行だけ既定値を上書きします。

## スコープ

- MADR 4.x 形式を使用し、新しい標準は作りません。
- CHECK は `constraints:` ブロックで表現できる構造的証拠のみ評価します。
- INIT、CREATE、INDEX の決定的な出力は 8 locale で提供されます。
- MVP 以降の作業は [`project-roadmap.md`](../../project-roadmap.md) に記録します。

## コントリビュート

まず [`AGENTS.md`](../../AGENTS.md) を読んでください。このリポジトリ共通の
作業ルールとブランチポリシーが書かれています。

## ライセンス

[MIT](../../LICENSE)
