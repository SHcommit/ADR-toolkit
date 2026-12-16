# Decision Observatory

The optional Electron workspace explores and edits local Markdown, with a Python
document core shared with CLI operations. Markdown and Git remain authoritative.
The desktop beta works locally without an account, remote service or AI model.
See [workspace search and architecture](workspace-search.md) for the detailed
contracts, runtime requirements, resource limits and evaluation scope.

## Install a desktop build

The v1.1.2 skill release does not include a desktop installer. If you do
not already have a trusted build, [run from source](#run-locally).
For maintainers, the [desktop workflow](../.github/workflows/desktop-installers.yml)
defines the platform artifacts. Choose a successful run for the intended commit. Extract
the Actions artifact and compare the installer with its adjacent SHA-256 file.
An integrity check alone does not establish publisher identity. These builds
lack Apple Developer ID notarization and Windows Authenticode signing. If your
OS blocks one, use the source workflow below or wait for a signed release.
Keep system security protections enabled.

- **macOS** — Check About This Mac. Choose arm64 for an Apple chip, x64
  for Intel. In Terminal run `shasum -a 256 -c *.dmg.sha256` from the extracted
  directory. Open the DMG, drag the app onto Applications and eject the disk.
- **Windows x64** — In PowerShell, run `Get-FileHash .\ADR-Observatory-*.exe`
  or `Get-FileHash .\ADR-Observatory-*.zip` and compare with the matching
  checksum. Run the installer for your account, or extract the portable ZIP
  to a new folder and launch ADR Observatory.exe. Keep its resources alongside it.
  The portable app still stores the local search index in your user profile.

Open the app and select **Open project** to detect the decision folder, or
**Open exact folder** to choose it yourself. Search for a distinctive word. Opening a folder
does not edit documents. Saving and moving do. To upgrade, close the app
and replace the Mac app, run the new Windows installer or extract the new
portable version separately. Removing the app leaves your documents and
can leave the local text index in the profile.

## Build installers

Use native Node 22 and Python 3.12 of the same architecture. Run `npm ci`
in `apps/observatory`. On macOS install the build dependencies in a virtual
environment with `python -m pip install -r packaging/requirements.txt`.
On Windows install Inno Setup 6. Run `npm run installer`. The native builds
test an isolated app with the system Python override set to a missing path.
The Windows workflow additionally installs to a temporary directory and
runs the test against the installed app. Output and SHA-256 files go under
`installers/` and are not uploaded to GitHub Releases automatically.

`npm run portable:windows` can cross-build the ZIP using checksum-verified
Electron and CPython archives. It does not execute Windows binaries on macOS.
Local verification covered Apple Silicon and Intel via Rosetta, with the
folder picker substituted. Windows execution requires a Windows test run.

## Run locally

Run the following commands from the repository root in a checkout that
contains `apps/observatory/packaging/pdf-requirements.txt`. Use Node.js 22,
Python 3.10+ and SQLite with FTS5 trigram support. This creates an isolated
Python environment and points Electron at the same interpreter used to install
the PDF reader. Packaged builds use their own runtime.

**macOS · Terminal**

```sh
python3 -m venv .venv-observatory
export ADR_TOOLKIT_PYTHON="$PWD/.venv-observatory/bin/python"
"$ADR_TOOLKIT_PYTHON" -m pip install -r apps/observatory/packaging/pdf-requirements.txt
```

**Windows · PowerShell**

```powershell
py -3 -m venv .venv-observatory
$env:ADR_TOOLKIT_PYTHON = (Resolve-Path .venv-observatory/Scripts/python.exe).Path
& $env:ADR_TOOLKIT_PYTHON -m pip install -r apps/observatory/packaging/pdf-requirements.txt
```

**Both platforms**

```sh
cd apps/observatory
npm ci
npm run build
npm start
```

In a new terminal, repeat the line setting `ADR_TOOLKIT_PYTHON` from the
repository root, then run `cd apps/observatory` and `npm start`. To try
the bundled repository examples from that directory, use
`npm start -- --adr-folder="../.."`. If your terminal cannot find `py`,
use `python` instead of `py -3` after checking `python --version`.

Choose a specific documentation directory. Opening/refreshing scans source files
and builds a disposable index in Electron's user-data cache, outside that directory.
Open project resolves a relative ADR_DIR, then .adr-toolkit.json adr_dir,
then docs/decisions, docs/adr, docs/adrs, docs/architecture/decisions,
docs/architecture/adr, decisions, adr or adrs in that order. A missing configured
path or Git root without a recognized path prompts manual selection. Open exact
folder bypasses detection. Other ordinary folders are read directly.

Multiple documents open in Overview. A single document opens in the reader.
Overview covers the entire indexed directory, including README files. Sparklines
use calendar months or days and present-day status.
The 365-day threshold flags accepted records for review only. Missing dates are
excluded. Links count distinct unambiguous neighbors. Topics combine tags and
ten frequent terms from the title (weight four) and first 8192 body characters,
with simple Korean suffix stripping. These are lexical hints, not semantic
analysis. Inferred topics exclude near-universal terms.
The diagram caps neighbors per group, while each group lists all members.
Folders expand on demand without moving any files. Local diagnostics opens below the decision map. The reader keeps it at the bottom. Settings switches between Korean and English.
On macOS and Windows, Watching means the app listens for Markdown and PDF changes.
Updates wait while editing. Use the top-bar Refresh action after switching
branches, renaming folders, or if an event was missed. To open a source build
directly at a project, run `npm start -- --adr-folder="/absolute/project/path"`.
 Selecting the whole home
directory may place the app cache inside the selected source scope and is refused.

## Explore and read

The default overview groups documents by explicit module metadata or directory.
A selected document shows full titles and direct explicit connections only,
paginated six at a time. Sparse neighborhoods use simple connection lines;
readable rows are available as an alternative. The global canvas is not rendered.
Directory groups do not imply semantic clustering or architectural dependencies.

Search covers title, ID, path and heading sections. Results show a plain-text
snippet, source heading/line and matching reason. Exact ID/path matches take
priority over referenced mentions. Clicking a result opens its source section.
A changed content hash prevents presenting an outdated indexed result as current.
There is no embedding, RAG, automatic acceptance or decision-quality score.

**Home** returns to the dashboard. **Document** restores the current reader or
editor. The sticky section strip scrolls horizontally. Expand **Folder** in the
sidebar to select the full path. Markdown previews render headings, emphasis,
lists, code and tables with raw HTML disabled. Links and images stay inert.

For searchable PDFs, place the files inside the indexed decision directory.
Open a result to read the matching page. See [PDF limits](workspace-search.md#pdf-evidence).

Use **Open Markdown or PDF** for a separate read-only preview. Markdown files
up to 1 MiB and PDF files up to 64 MiB open locally without joining the index.
PDF pages render one at a time with page controls and zoom. Encrypted PDFs
are unsupported. Close with Escape to return to the workspace.
Historical states are labeled; an explicitly recorded
replacement can be opened. Missing metadata remains Unspecified; freeform notes,
RFCs and README references do not have to be converted into ADRs.

## Edit and organize

Saving is explicit, checks expected source text, validates supported managed ADR
metadata in the Python core and replaces the file through a temporary file.
Identity, status and replacement-link changes must use the CLI lifecycle workflow.
Imported unsupported frontmatter can be preserved during body edits. Validation
does not prove the narrative is correct or the code complies with the decision.

Moving shows a read-only source/destination and link-impact preview. Inbound
Markdown/reference links, affected outgoing relative links, Wiki-link ambiguity,
collisions and scan warnings block a move until reviewed. Mutation recalculates
the plan and checks source content again; it never overwrites a destination.
This is single-file relocation, without automatic link repair or bulk folder moves.

Use stable bounded-context directories and stable global IDs. Keep superseded
rationale reachable. Do not encode mutable status in a path or silently normalize
an imported team's writing convention.

## Security and verification boundaries

The renderer is sandboxed with context isolation and no Node integration.
Preload exposes named workspace operations, not a shell or arbitrary filesystem.
New windows, navigation and permission requests are denied. Python is invoked
without a shell or network port. Serialized operations validate workspace identity.
Private document content is not sent to an embedding or external LLM service.

Root/path/symlink checks and expected-content checks are useful safeguards, but
independent concurrent filesystem replacement remains a race-hardening limit.
Use Git for recoverable history. Search caches are snapshots, not source documents.

Node tests cover the real Python bridge and main-process IPC with a mocked Electron
window; they do not establish screen-reader, native-dialog or visual quality.
Cross-platform CI runs the test/build suite on Linux, Windows and macOS; signed
application distribution and human usability evaluation are separate.

## Design references

MADR and adr-tools inform writing/lifecycle conventions. Grafana, Linear,
TradingView and Toss were interaction/visual references, not integrations.
Cytoscape, D3 and Dagre were investigated in earlier canvas iterations; the
current focused tree/rows do not use those engines, so unused runtime packages
were removed. Reintroduce a graph engine only for a measured interaction need.

The research assessment and prioritized follow-up are recorded in
[the source review](observatory-review.md) and
[the Google report reconciliation](google-research-reconciliation.md).

## Recovery and local diagnostics

Save and move commit the filesystem change before scanning. If only the scan
fails, the main process blocks operations on that stale snapshot. Retry indexing
or reopen the directory. Repeated scan failures keep the recovery action
available. A successful refresh restores the query, available filters and
selected path when present. A failed write leaves the editor available.
Recovery state is in memory. After a crash, inspect the working tree and reopen
the folder before repeating an edit. A retry cannot fix missing Python, an
unwritable cache or corrupt SQLite files by itself.

Search percentiles require actual search samples. Reads and index operations have separate timings. Expand **Local diagnostics** to poll the serialized IPC queue every two seconds.
Attempts include ongoing operations. Indexing and file changes count separately.
The queue excludes the running task. Counts span folders until app restart.
Search samples cover the latest 100 successful renderer queries including
zero hits and refresh-triggered queries, from scheduling through debounce,
IPC and two animation frames. Median and p95 use nearest rank. Bars run from
zero to the largest sample. Superseded responses are counted separately.
Renderer timing resets on reload. These measurements are local estimates.

After building, run `npm test`, `npm run test:ui` (Playwright Chromium) and
`npm run test:native` (graphical desktop). The native test substitutes the
directory picker, uses a temporary profile and documents, deliberately blocks
the index directory after editing and checks that recovery writes only once.

![Local diagnostics after a simulated indexing failure](images/observatory-diagnostics.png)

The macOS Electron smoke run above used temporary documents and an injected
index failure. The latency samples are illustrative, not a benchmark.

### Home activity

The four totals include undated records. Their lines accumulate dated records by
decision date using **today's status**, not historical status transitions.
Weekday view keeps a 30-day timeline on the cards and groups the bars Monday
through Sunday. The monthly view includes the current partial month and 11 prior months.

Select **Git changes** to count distinct indexed paths touched per interval in
local HEAD history (committer time, local calendar). This excludes uncommitted
edits, deleted paths, previous names and files outside the index. Shallow history
can undercount. The app does not fetch history. Refresh after committing.
Git is optional. When history is unavailable or exceeds the two-second or 4 MiB
budget, the chart still supports decision dates. Select a bar for its documents,
then open one to follow its direct connections.

If the selected period contains no new decisions in a category, the card
shows its latest recorded date when available. Empty activity periods offer
a shortcut to the year view. Settings sits to the right of Refresh.

Home starts at 12 months. Above 60 documents, workspaces with multiple
modules open on Modules. The overview displays up to seven groups (four on narrow screens).
Topic lines count overlapping documents. Module lines count direct links between
members of different modules. Only the strongest connections among displayed
groups are drawn. Groups without connections use a compact list. Expand the
searchable group directory to explore the rest or open a single-document tag.
Choose a group to see up to ten member dots (six on narrow screens) and the
complete paginated member list. The sidebar shows 10 results per page.
Use the arrows or type a page number and press Enter. Search covers the
whole indexed workspace, subject to filters. Reduced motion disables chart
entrances and smooth scrolling.

## Dashboard and storage decision

Scope of [issue #57](https://github.com/SHcommit/ADR-toolkit/issues/57):
one repository, one local user, no service to administer. Start with these tasks
in priority order.

1. A contributor searches for a decision by ID, phrase or owner, follows its
   direct references and checks the original Markdown paragraph or PDF page.
2. A reviewer filters proposals and older accepted decisions, then checks
   supersession links before recommending a change. Age alone is not evidence
   that a decision is wrong.
3. A maintainer compares recorded decision dates with local Git activity and
   checks index failures before interpreting a quiet period.

A snapshot can count documents by status, tag and module. Git activity measures
file changes. Neither establishes time to approval. Before reporting review
latency, capture proposal and acceptance timestamps against a stable decision
ID and revision. For violation and exception trends, persist dated check results
and exception start, expiry and resolution events. Keep missing events unknown.
The current session diagnostics cannot reconstruct those histories.

| Delivery option | Benefit | Cost and adoption trigger |
| --- | --- | --- |
| Static SVG or single HTML export | Easy to share offline with reviewers | Regenerate after each change and review embedded content before sharing. Prefer this for read-only snapshots. |
| Local Electron app | Live navigation, source edits and private local search | Requires platform packaging and local indexing. Use for the first interactive workflow. |
| Grafana | Shared time series and alerting | Requires an exporter, event retention and access controls. Pilot only when two teams need the same recurring alert and have agreed on its event definitions. |
| Hosted web dashboard | Cross-repository queries without a local install | Requires repository permissions, a sync service, backups and tenant isolation. Revisit when users repeatedly need simultaneous access to at least two repositories. |

### Source of truth and recovery

Keep Markdown and Git authoritative. They support offline editing, portable
clones, line-level review and rollback. SQLite accelerates repeated reads but
duplicates sensitive text and can lag behind edits. Keep each index outside the
repository. Refresh after checkout. If a write succeeds and indexing fails,
retry the index without repeating the write. To migrate an index format, build
a separate cache from the same checkout, compare paths, hashes, links and
sample queries, then switch caches. Keep the previous cache until verified.
Back up source documents, including uncommitted work, independently of the cache.

An authoritative SQL store could enforce transactions across concurrent edits
and preserve event history. It would also require schema migrations, tested
database restores, a Markdown export for PR review and conflict handling for
offline writers. Reconsider only after observing concurrent edits that file
review cannot handle. Trial a read-only import with stable IDs, reconcile
duplicates and compare round-trip exports before any cutover. Freeze writes
during cutover and retain the source snapshot for rollback. Avoid dual writes.

### Proposed pilot criteria

These are targets, not measured results. On each supported platform, ask five
new users to locate a cited passage and identify a replacement decision.
At least four should finish both tasks unassisted within five minutes. Use
[the retrieval evaluation](workspace-search.md) on at least 30 labelled
queries, targeting Recall@5 of 0.90 or higher. Measure end-to-end p95 separately
over 100 warm searches on a 5,000-document fixture, targeting under one second.
Record hardware and corpus size. Require zero changed source hashes after a
read-only rebuild and matching result paths before and after cache replacement.
Investigate failures before expanding to a shared service.
