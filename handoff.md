# Handoff

## Current task
User authorized implementing the review follow-up on fix/observatory-review.
The replacement Google research document was read and reconciled against source.
Target develop via PR from fix/observatory-review. Existing untracked work/ is untouched.

## Implemented

- CLI follow-up in skills/adr-toolkit/scripts and SKILL.md covers directory selection, module queries and relationship checks. Regression tests in tests/integration/test_cli.py and PDF checks in both CI workflows. Next verify Windows CI. Existing config files remain user-owned.
- Shared Python workspace core: CLI workspace scan/search/validate/move-plan.
- Desktop scans use the Python parser; JavaScript metadata parser removed.
- Disposable external SQLite FTS5 heading-section index, hash-based chunk updates,
  removed-file cleanup, literal short-Korean fallback, identifier expansion,
  exact-ID/path priority and bounded result pages.
- Search snippets, heading/line navigation, source-hash freshness refusal,
  historical-state guidance and explicit replacement navigation.
- Core schema validation before save and protected identity/lifecycle fields.
- Read-only link-impact move preview; mutation recomputes blockers and checks
  expected content. No automatic link repair.
- Serialized, workspace-bound IPC and async Python process bridge with no shell.
- Source-read evaluator with retrieval metrics and source hash verification.
- Role-aware skill guidance, updated product docs and cross-platform test/build CI.
- Unused D3/Dagre/Cytoscape runtime packages removed via npm uninstall; lock regenerated.

## Verification
- Fresh Python suite: 599 passed, one existing fork deprecation warning;
  branch coverage 89.97%, above required 85%.
- Desktop: 13 Node tests passed, including real Python bridge and mocked main IPC.
- 5,001-document fixture: index + bounded query about 4.46 seconds on this machine;
  5,001 matches, 50 returned results, about 1.61 MB summary payload. Not a UI SLA.
- OnMaru read-only smoke: 26 documents (now includes two README references),
  six source-checked document queries all rank their expected document first,
  one absent-evidence query returns none; before/after source hashes unchanged.
  Seven author-labeled cases are not a human-validated natural-language benchmark.
- Ruff, version synchronization and diff checks pass.
- Final renderer rebuild passed after async editor-race protection adjustment.
- No command sessions remain running.

## Next steps / limits
Broader human-labeled search/skill evaluations, file watching and cache recovery,
Python packaging/signing, form editing and automatic link repair/rollback remain.
No embeddings/RAG, general YAML support or installed-skill hash synchronization.
Independent filesystem replacement races remain; UI visual/accessibility quality
and remote cross-platform CI were not verified in this task.
Installed ~/.agents and ~/.codex skill copies were inspected but not overwritten.

## Latest visualization request
User requested report-builder visualization of the pipeline and screen experience.
Added docs/reports/observatory-system/report.json and engine-generated report.html:
8 sections, 6 explained capabilities, 2 runtime scenarios, 4 proposed screen modes.
The architecture-c4 template's six required sections remain; user-flow/wireframe
sections are intentional extensions. Screens are proposals, not Electron captures.
Browser tests at 390/700/1100/1440 verify 14 state transitions per width, zero page
overflow, effective SVG text about 13.9px+, flow-card navigation, print step
visibility and no-JS execution fallback. No page errors or external requests.
Screenshots and browser-validation.json are generated artifacts; report.json is
the content source. build.py regenerates storyboard and HTML via the skill engine.
--react trial had an upstream syntax error; native engine output supplies all
needed interactions. Skill cache unchanged, failure recorded in improvements.md.
Final report source/template and HTML static checks passed, source reference paths
exist, Ruff and whitespace checks passed. Browser validation includes explicit
reduced-motion pause. No command sessions remain running.

## Final open-source design review
User asked whether the screen design is attractive and easy for outside developers.
Verdict: maintain the restrained visual direction; do not claim public-product
readiness or externally validated usability. Report now has nine sections,
including open-source-review.md and product renderer test screenshots.
Fixed actual src.js/style.css: reader before relationships, first-open guidance,
loading notice/inert reader, empty-folder clearing, clear/retry search actions,
alert errors, 16px reading body, 13px secondary text, concise zero-link state.
Added renderer-smoke.cjs / npm run test:ui. Built renderer with mock bridge checked
at 390/700/1100/1440: keyboard open/filter, content order, load lock, empty search,
empty workspace cleanup, error announcement, no page overflow or page errors.
Desktop 13 tests and build passed fresh. Python backend unchanged in this review;
599-test result remains the prior full-suite run. Native Electron dialogs, full
WCAG/assistive-technology review and external user studies remain unverified.
Report build, final four-width browser check, Ruff/version-sync/diff checks passed.
All report references and renderer evidence remain local. No command sessions remain running.

## Report search-field refinement
User specifically requested a more natural search area in the final-review report.
Updated only the report design/source and its verifier, not the Electron product.
S-01 now uses supported wireframe html/customCss: native search input with focus
feedback, secondary native status/folder selectors, flatter results with excerpts,
and a result button that opens S-02. One input persists across state examples.
Results are explicitly fixed example data; editing does not execute real search.
report.json was compiled through build.py; generated HTML was not hand-edited.
Final template/HTML checks pass. Browser checks at 390/700/1100/1440 confirm no
page overflow, 14 state transitions per width, 13.9px+ SVG text, input/filter
preservation, focus feedback, result navigation, print and no-JS fallbacks.
No external requests/page errors. Ruff and whitespace checks passed. No command
sessions remain running.

## Observatory report final review
Updated docs/reports/observatory-system/report.json and regenerated the report and browser evidence. Verified section and stale-cache misses in a temporary Python workspace, static HTML and four browser widths. No product changes. Next verify post-write scan failure and recovery in native Electron before release. See improvements.md.

## 2026-12-17 Observatory reliability
Implemented stage-specific index retry, diagnostics, query recovery and module filtering
in apps/observatory. Updated README, decision-observatory, workspace-review and logs.
Fresh Vite build, 13 Node tests, eight renderer widths and native macOS Electron
smoke passed with a temporary profile and stub folder picker. Next verify Windows
and Linux GUI recovery and packaging. Recovery state does not persist across crashes.

## Desktop packaging
Added apps/observatory/packaging, packaged bridge selection, Electron smoke support,
Desktop installers workflow and README/install docs. Generated local macOS arm64
and x64 DMGs (Intel under Rosetta) and a Windows x64 ZIP in the ignored installers
folder. Both Mac packaged tests passed. Windows ZIP verified structurally only.
Next run Windows installer and installed-app workflow on Windows before public
distribution. Signing/notarization pending. No publication or remote CI run.

## Project root navigation
Updated Observatory main/preload, renderer, layout, view model, tests and docs.
OnMaruBE root opened 421 documents with 0001 selected. Clicking 0002 collapsed
diagnostics and displayed its text. Native macOS external edits, eight renderer
widths and 14 Node tests passed. Windows event handling still needs Windows CI.
Rebuild installer artifacts before distributing this change.

## Observatory dashboard
Updated apps/observatory (scope detection, atlas, navigation, tests), workspace
topic extraction, repository skill and guides. OnMaruBE root resolved to
docs/decisions with 26 files. Verified dashboard interactions in macOS Electron.
No OnMaru files changed. Existing packaged installers and installed skill copies
predate this change. The review age is a prompt and terms are lexical hints.

## Dark reader and file preview
Updated Observatory renderer, reader styles, PDF/Markdown dependencies, packaging
notices and UI/native tests. Verified the OnMaru dashboard, sticky rail, 3px sidebar
scrollbar, expandable path, two-page PDF zoom and Markdown preview on macOS.
Files opened separately are read-only and not indexed. Rebuild installers before
distribution. Windows runtime tests remain pending.

## Observatory PDF and reader pass
Updated workspace.py, desktop packaging, reader, atlas, diagnostics, locale, styles, smoke tests and docs.
PDF matches open by page. Citation links are evidence only. Tested with synthetic PDFs and separately with OnMaruBE decisions.
Next step is native Windows validation of the portable build. No OCR. Some technical errors remain in English.

## Home activity
Updated Observatory atlas, workspace Git reader, main process, view-model tests, docs and ADR skill (including local copies).
OnMaruBE had 26 records, 19 connected and 3 distinct indexed files touched in the preceding 30 days.
Git data is local HEAD only. Next release should rebuild desktop artifacts for this change.

## Home visual refinement
Updated atlas.mjs, atlas.css, src.js and polish.css. Settings follows Refresh.
Inactive periods show the latest recorded date on each card and a range shortcut instead of empty bars.
Rebuild installers for distribution. Verify on Windows when available.

## Home navigation and volume
Updated atlas.mjs, pager.mjs, polish.css, src.js and electron-smoke.cjs.
Checked a temporary Electron workspace of 500 documents across 20 modules,
including sidebar page 10 and search page 2. Default window is 12 months.
Next distribution build should include this change. Windows UI remains untested.

## Stable document selection
Observatory src.js retains sidebar rows when reading, polish.css removes list re-entry,
core-bridge.cjs forwards the bounded search size. Sidebar now pages by 10.
Tested OnMaruBE page 2 scroll and 500 generated records. Added PDF row identity check in electron-smoke.cjs.
Next distribution needs a rebuild. Windows UI still untested.

## Decision map classification and entrance
Updated create, schema, CLI, SKILL.md and two installed skill copies. README covers topic and module selection.
Updated atlas, src and polish for staged entry and stable sidebar paging. Added create and atlas regressions.
Verified installed/source CLI drafts in Electron and OnMaruBE page navigation. Distribution builds remain pending.

## Bookmark and onboarding
Added guide.mjs, guide.css, mascot assets and offline bake script, plus first-run checks in both UI smoke suites.
Sidebar uses one scroll surface and a sticky project name and pager. The guide stores dismissal locally.
Development builds use a pre-rendered Sculta model. Next packaging pass should verify the new artwork in both installers.

## Decision map overview
Replaced map paging in atlas.mjs with decision-map.mjs and atlas.css. Shared topics and modules use distinct edges. Singletons open from a searchable disclosure. Selection drills into group members, and only document lists page.
OnMaruBE and the generated 500-document workspace exercise the new flow. Rebuild installers before release.

## README and installation
Updated English and Korean entry pages and docs/decision-observatory.md, ignored the isolated Python environment.
Verified public develop at 23f8fb2 builds and opens Open directory on macOS. Release v1.1.2 has no desktop assets.
Refresh installer links after publishing a signed build. Windows commands require native validation.
