# Handoff

## Current task
Decision Observatory implementation on `feature/decision-observatory`.

## Touched files
- `apps/observatory/`: optional Electron/D3/Dagre local document viewer and loader test.
- `docs/decision-observatory.md`: research, architecture, writing/directory policy and limitations.
- `docs/design-system/`: generated design recommendation (documentation landing result; dashboard uses explicit product constraints instead).
- `skills/adr-toolkit/SKILL.md`, `.gitignore`, `changelog.md`, `improvements.md`.

## Verification
- Python suite: 572 passed (one existing fork deprecation warning).
- Desktop build and loader test passed.
- Electron launched with Playwright; widths 1440/1024/768/390/420/700/900 had no page overflow.

## Next step
Finish graph interaction depth, configurable CLI writing profiles, packaging and directory move previews listed in improvements.md. Review changes before committing or opening a PR.

## Open risk
Initial read-only implementation, not a packaged production application. Desktop accepts freeform/nested files; strict CLI contracts remain unchanged. No automatic watcher, editor or move operation. Graph needs typed legend/focus and large-workspace limits. Untracked `work/` predates this task and is untouched.

## Follow-up implementation
- Added save/move IPC and guarded filesystem operations; editor with unsaved-change prompt.
- Cytoscape graph, Dagre placement, typed edges, zoom/pan/focus and relationship text alternative.
- Refreshed sidebar and editor styling; design intent in docs/visual-plan.md.
- Fresh desktop build and 2 loader/mutation tests pass. Bulk folder rename remains unsupported; Markdown path links block document moves for manual review.

## Glass refinement
- Fixed native-select chevron spacing using appearance:none, 16px icon, 14px trailing inset, 44px text reserve.
- Added Tier 1 glass navigation/panels, opaque reading surface and project identity.
- Actual OnMaruBE directory loaded read-only: 24 documents, 46 explicit relationships, 0 loader warnings.
- Fresh build and both mutation/loader tests passed.

## Compact workspace correction
User rejected large dashboard scale. Replaced CSS with compact neutral workspace, summary strip, independent scrolling navigation and custom filter popovers. Fresh build and both loader/mutation tests pass. UI typography is intentionally denser following the explicit user request. Validate advanced screen-reader listbox behavior before release.

## Focused relationship correction
Replaced global canvas with selected document + direct-neighbor rows, full titles, typed directions, and six-neighbor pagination. No selection shows an explicit prompt. GitHub skill research in docs/graph-skill-research.md. Canonical Agent-toolkit graph skill received complexity budget; plugin export pending, unrelated dirty changes preserved. Large directory loading is still unbounded and not claimed scalable.

## Adaptive display and bounded loading
User clarified that 5k is illustrative; representation must follow meaningful density, grouping and task. Added user-switchable lines/rows and explanatory initial choice. Module overview uses metadata/directory evidence. Background worker summary scan with lazy bodies; sidebar 50/page, modules 12/page, connections 6/page; 20k docs/256MiB/30k dirs/60s scan guards. 5,001 fixture passed: 669ms scan, 1.20MB summary. Actual OnMaru: module navigation, lazy read and six-neighbor cap verified, widths 1440/700/390 fit. Skill canonical source exported and installed SKILL.md updated byte-for-byte; full Agent-toolkit suite not run, no release published. Search is title/path plus already loaded body; no fulltext guarantee. Summary mutations still rescan via legacy full-body mutation helper before worker refresh; optimize before large-edit workflows.

## Integration request
User authorized committing, pushing and merging this ADR-toolkit change into develop. Exclude pre-existing untracked work/ and separate Agent-toolkit changes. Fresh verification: desktop 3 tests and production build pass; Ruff, version synchronization and diff checks pass. Python suite running before commit; merge through PR after required CI succeeds.
