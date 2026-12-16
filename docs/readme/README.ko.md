<p align="center">
  <img src="../../skills/adr-toolkit/assets/bookmark.png" width="112" height="112" alt="" />
</p>
<h1 align="center">ADR Toolkit</h1>
<p align="center"><strong>결정의 이유를 Markdown에 남기고, 관련 문서와 근거를 한눈에 찾아보세요.</strong></p>
<p align="center"><a href="#사용법">사용법</a> &nbsp; · &nbsp; <a href="#electron-설치">Electron 설치</a> &nbsp; · &nbsp; <a href="#화면-안내">화면 안내</a> &nbsp; · &nbsp; <a href="#설치">스킬 설치</a></p>

<p align="center"><a href="../../README.md">English</a> &nbsp; · &nbsp; <a href="README.ko.md">한국어</a> &nbsp; · &nbsp; <a href="README.ja.md">日本語</a> &nbsp; · &nbsp; <a href="README.zh.md">简体中文</a> &nbsp; · &nbsp; <a href="README.fr.md">Français</a> &nbsp; · &nbsp; <a href="README.es.md">Español</a> &nbsp; · &nbsp; <a href="README.de.md">Deutsch</a></p>

<p align="center">
  <a href="https://github.com/SHcommit/ADR-toolkit/releases/tag/v1.1.2"><img src="https://img.shields.io/badge/release-v1.1.2-0b8fd3?style=flat" alt="Release: v1.1.2" /></a>
  <img src="https://img.shields.io/badge/python-3.10%2B-3776ab?style=flat" alt="Python: 3.10+" />
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/license-MIT-55aa00?style=flat" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/ADR_locales-8-7a2cb8?style=flat" alt="ADR locales: 8" />
  <img src="https://img.shields.io/badge/README_languages-7-0b8f3a?style=flat" alt="README languages: 7" />
</p>

ADR Toolkit은 agent-native Architecture Decision Record 도구입니다. 저장소와
기존 결정을 먼저 살펴본 뒤 질문하고, 승인된 MADR 형식으로 새 결정을 기록하며,
Accepted ADR의 `constraints:` 규칙과 diff를 비교해 구조적 충돌을 확인합니다.

> ADR Toolkit은 [SHcommit/ADR-toolkit](https://github.com/SHcommit/ADR-toolkit)에서 [adr-toolkit/ADR-toolkit](https://github.com/adr-toolkit/ADR-toolkit)로 이전했습니다. 기존 링크도 이 저장소로 연결됩니다. [@SHcommit의 커밋 기록 보기](https://github.com/adr-toolkit/ADR-toolkit/commits/master/?author=SHcommit)

## ADR Observatory · 다운로드

**[Mac (Apple Silicon)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-arm64.dmg)** · **[Mac (Intel)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-macOS-x64.dmg)** · **[Windows (x64)](https://github.com/adr-toolkit/adr-observatory-downloads/releases/download/v1.1.2/ADR-Observatory-1.1.2-Windows-x64.exe)**

[v1.1.2 · SHA-256](https://github.com/adr-toolkit/adr-observatory-downloads/releases/tag/v1.1.2) · 미리보기 버전 · macOS 미공증, Windows 미서명

Mac에서는 DMG를 열고 앱을 응용 프로그램 폴더로 옮기세요. Windows에서는 EXE를 실행하세요. 스킬 설치 없이 **Open project**로 프로젝트를 열 수 있습니다.

### 문서 5,001건을 다루는 화면

macOS용으로 패키징한 앱에서 가상 프로젝트 Northstar를 열었습니다. Markdown 5,000건과 PDF 1건의 현재 상태를 카드로 확인하고, 결정일 기준 월별 분포를 막대그래프로 살펴봅니다.

![문서 5,001건을 다루는 화면](../images/demo-home.png)

### 본문에서 결정 이유 찾기

`idempotency key`를 검색하면 Markdown 3건과 PDF 1건이 나옵니다. 결제 재시도 문서를 열면 중복 청구를 막는 방법이 적힌 문단으로 바로 이동합니다.

![본문에서 결정 이유 찾기](../images/demo-search.png)

<details>
<summary>모듈별로 보기</summary>

Modules에서 결제와 주문 모듈을 비교합니다. 선은 서로 다른 모듈의 문서가 명시적으로 참조하는 관계입니다.

![모듈별로 보기](../images/demo-modules.png)

</details>

<details>
<summary>연결된 근거 따라가기</summary>

Related decisions를 누르면 ADR-0001과 직접 연결된 문서 6건이 표시됩니다. 결제 테스트 보고서도 여기서 찾을 수 있습니다.

![연결된 근거 따라가기](../images/demo-links.png)

</details>

<details>
<summary>PDF 검색 결과 열기</summary>

`original charge ID`를 검색해 보고서 2쪽으로 이동합니다. 예시에서는 결제를 세 번 요청해도 한 번만 청구됐습니다.

![PDF 검색 결과 열기](../images/demo-pdf.png)

</details>

## 사용법

**먼저 읽어보기** — 아래 설치 방법으로 앱을 실행한 다음 이 저장소의
[docs/decisions](../decisions/) 폴더를 열고 `ADR-0001`을 검색하세요.
[첫 번째 결정](../decisions/0001-record-architecture-decisions.md)에서 이 프로젝트가 설계 결정을 기록하기로 한 이유를 확인할 수 있습니다.
문서를 읽는 데 AI 계정이나 스킬은 필요하지 않습니다.

**내 프로젝트에 기록하기** — [스킬 설치](#설치) 후 프로젝트를 연 에이전트에 다음과 같이 요청하세요.

1. “adr-toolkit으로 기존 ADR 저장 위치를 확인해 줘. 초기화가 필요하면 생성할 파일을 먼저 보여 줘.”
2. “결제 재시도에 지수 백오프를 선택한 이유를 코드에서 확인하고, 대안과 단점, 관련 ADR을 포함한 초안을 보여 줘.”
3. “주제는 retries, 담당 모듈은 payments로 분류해 줘.” 초안과 연결 근거를 확인한 뒤 저장을 승인하고 Git에서 변경 내용을 검토하세요.
4. “이번 변경이 채택된 ADR 규칙과 충돌하는지 확인하고 근거를 보여 줘.”

## Electron 설치

[macOS·Windows용 ADR Observatory 다운로드](https://github.com/adr-toolkit/adr-observatory-downloads/releases)에서 운영체제에 맞는 파일을 받으세요. 스킬, AI 계정, Node.js, Python 없이 사용할 수 있습니다. [파일 검증 및 설치 안내](../decision-observatory.md#install-a-desktop-build)를 확인하고 앱에서 **프로젝트 열기**를 선택하세요.

## 화면 안내

**Settings → Language → 한국어**로 전환할 수 있습니다.
첫 실행 안내를 건너뛰어도 책갈피 옆 **?**에서 다시 볼 수 있습니다.

| 화면 | 사용하는 방법 |
| --- | --- |
| 왼쪽 메뉴 | 프로젝트 열기는 ADR 경로를 자동으로 찾습니다. 폴더 직접 열기는 지정한 폴더를 색인합니다. Markdown·PDF 단일 파일 열기는 미리보기만 제공합니다. |
| 홈 | 전체 문서, 채택, 검토 후보, 과거 결정 카드를 눌러 해당 목록을 봅니다. 365일이 지난 채택 문서는 재검토 대상으로만 표시합니다. |
| 활동 | 기본 12개월에서 30일·요일별로 바꿀 수 있습니다. 결정일은 문서에 적힌 날짜, Git 변경은 로컬 커밋 기준입니다. 막대를 누르면 해당 문서가 나옵니다. |
| 의사결정 지도 | 주제는 `tags`, 모듈은 `module` 또는 폴더, 연결은 명시된 참조를 사용합니다. 그룹 이름을 눌러 들어가고 상단 경로나 Esc로 돌아옵니다. |
| 검색 | 상태와 폴더로 결과를 좁히고 ID나 문구를 검색하면 Markdown 단락이나 PDF 페이지로 이동합니다. 이미지뿐인 PDF의 본문은 검색할 수 없습니다. |
| 문서 | 목차와 관련 문서를 탐색합니다. Markdown은 편집과 이동이 가능하며 PDF는 읽기 전용입니다. 홈을 누르면 대시보드로 돌아갑니다. |
| 로컬 진단 | 지도 아래에서 색인 시간, 검색 지연, 대기열, 작업 실패를 확인합니다. 검색 지연은 첫 검색 후 표시됩니다. |

문서 본문은 로컬 검색 색인에 저장됩니다. 저장과 이동은 원본 파일을 변경합니다.
브랜치를 바꾼 뒤 새로고침하세요. 파일 변경이 끝나고 색인만 실패했다면 **색인 다시 시도**로 복구하세요.

## 하는 일

| Operation | 설명 |
|---|---|
| **INIT** | `docs/decisions/` 디렉터리, 템플릿, ADR-0001을 초기화합니다. |
| **DISCOVER** | 매니페스트, 코드, git history에서 과거의 암묵적 결정을 찾아 회고 ADR 초안을 만듭니다. |
| **RECORD** | 새 결정을 기록합니다. 코드 조사를 먼저 하고, 확인이 필요한 내용만 최대 3개 질문합니다. |
| **CHECK** | diff를 Accepted ADR의 `constraints:`와 비교해 Related, Review required, Verified violation, No applicable constraint를 보고합니다. |

## 설치

`skills/adr-toolkit/`은 자체 완결형 패키지입니다. 사용하는 harness가 skill을
찾는 위치로 복사하거나 symlink한 뒤, 해당 adapter README를 따르세요.

| Harness | Install |
|---|---|
| Claude Code | [`.claude-plugin/`](../../.claude-plugin/) |
| Codex CLI | [`adapters/codex/README.md`](../../adapters/codex/README.md) |
| Gemini CLI | [`adapters/gemini-cli/README.md`](../../adapters/gemini-cli/README.md) |
| Antigravity CLI | [`adapters/antigravity/README.md`](../../adapters/antigravity/README.md) |
| Cline CLI | [`adapters/cline/README.md`](../../adapters/cline/README.md) |
| Generic | [`adapters/generic/README.md`](../../adapters/generic/README.md) |

AI harness 없이도 interactive CLI를 사용할 수 있습니다.

```bash
python skills/adr-toolkit/scripts/adr.py create --interactive --dir docs/decisions --json
```

## 언어와 저장소 설정

저장 경로는 `--dir`, `ADR_DIR`, `.adr-toolkit.json`의 `adr_dir` 순으로 적용합니다.
지정하지 않으면 `docs/decisions`부터 기존 폴더를 찾습니다.
`init --dir architecture/records`는 새 설정 파일에 경로를 기록하며 기존 설정은 보존합니다.

`search --module payments --keyword retry`는 두 조건을 모두 만족하는 문서를 찾습니다.
`related --module payments --keyword retry`는 하나라도 일치하는 후보를 보여줍니다.
후보를 읽고 실제 관련된 ID만 연결하세요. `create --input draft.json --dry-run`으로
저장 경로와 메타데이터를 확인할 수 있습니다. 미리보기와 저장 모두 잘못된 ID, 누락,
중복, 모호한 대상과 자기 참조를 차단합니다.

도구가 결정적으로 생성하는 텍스트는 여덟 locale을 지원합니다:
`en`, `ko`, `ja`, `zh`, `fr`, `es`, `de`, `pt-BR`.

```bash
python skills/adr-toolkit/scripts/adr.py init --locale ko --dir docs/decisions --json
```

이 명령은 저장소 루트에 `.adr-toolkit.json`을 만들고, 이후 명령은 저장소
기본 locale을 사용합니다. 명시적 `--locale` 플래그가 있으면 한 번의 작업에
대해 기본값을 덮어씁니다.

## 범위

- MADR 4.x 형식을 사용하며 새 표준을 만들지 않습니다.
- CHECK는 `constraints:` 블록으로 표현 가능한 구조적 증거만 평가합니다.
- INIT, CREATE, INDEX의 결정적 출력은 여덟 locale로 제공됩니다.
- MVP 이후 작업은 [`project-roadmap.md`](../../project-roadmap.md)에 기록합니다.

## 기여

먼저 [`AGENTS.md`](../../AGENTS.md)를 읽어 주세요. 이 저장소에서 사용하는
공통 작업 규칙과 브랜치 정책이 들어 있습니다.

## 라이선스

[MIT](../../LICENSE)
