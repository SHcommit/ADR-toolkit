# ADR Toolkit and Observatory implementation review

This is a source review, not an external usability study or a numeric product
quality score. Reviewed on 2026-12-16 against develop merge 23f8fb2 and this
working branch. The initial Gemini URL returned metadata only. The replacement
Google document was read in full; source-level corrections, verified repository
metadata and implementation decisions are in `google-research-reconciliation.md`.

## Findings and disposition

| Area | Evidence | Assessment / action |
| --- | --- | --- |
| CLI governance | `skills/adr-toolkit/SKILL.md`, deterministic Python commands | Explicit lifecycle, significance and evidence rules are a useful foundation. They do not certify semantic correctness. Preserve them. |
| Existing-document workflow | Skill mostly describes creating/checking ADRs | Added review reference covering retrieval, citations, historical authority, freeform content and representation choice. |
| Desktop search | Previously depended on lazy body loading | Replaced with Python/SQLite section search, source snippets and exact-ID priority. |
| Focused graph | Direct neighbors, six-row pages, evidence-based folder/module groups | Good navigation baseline, not a community-detection engine. Replaced repeated per-edge record lookup with an ID map; exclude ambiguous IDs and retain direction/type. |
| Hidden rendering cost | Relationship details generated every connection despite paging | Removed the unbounded duplicate text rendering; visible paginated rows provide the text alternative. |
| Save refresh | Mutation helper rescanned entire workspace then main scanned again | Desktop suppresses redundant helper refresh; default mutation returns summaries. Move link preflight still reads bodies. |
| Editor correctness | Desktop directly writes Markdown; CLI validates richer schema | Raw edits protect identity/status/replacement fields and invoke core metadata schema validation. Lifecycle UI actions and repository-wide checks remain pending. |
| Metadata parity | Desktop hand parser vs Python schema | Desktop now invokes the Python core parser, with supported-subset fixtures and unsupported-YAML diagnostics. General YAML remains pending. |
| Safety | Expected-text check, root guards, symlink exclusion, no-overwrite move | Useful safeguards, not protection against concurrent malicious filesystem replacement. Single-writer and race-hardening remain work. |
| Delivery | Existing CI covered Python, not desktop | Added Node tests/build across Linux, Windows and macOS. This is not packaged-app or OS dialog verification. |
| UX confidence | Prior screenshots and manual OnMaru inspection | No independent user study; this change does not claim fresh visual approval or cross-platform GUI validation. |

## Priorities and acceptance criteria

1. **Trustworthy editing:** show validation diagnostics before committing a save;
   route lifecycle actions through CLI preview/mutation. Test valid freeform saves,
   invalid toolkit metadata, stale edits, rename collisions and failure recovery.
2. **Move planning:** list inbound relative links and preview exact file patches;
   user reviews plan before apply. Roll back partial updates; preserve stable IDs.
   Until then keep conservative refusal for path links.
3. **Metadata parity:** shared fixtures for block/inline arrays, quoted values,
   Unicode titles, missing/duplicate IDs and invalid frontmatter. Electron and CLI
   must agree on supported fields and explicitly report unsupported constructs.
4. **Search:** start with a local disposable full-text index and heading chunks.
   Evaluate identifier, Korean, phrase, no-result and historical-status questions.
   Track Recall@10, ranking, p95 latency and edit/delete freshness. BM25, semantic
   vectors, hybrid ranking and RAG are candidate stages, not automatic dependencies.
   Add semantic search only if a lexical baseline demonstrably misses user questions.
5. **Navigation:** filter by modules/status before expansion; explicit one-hop
   expansion, hidden counts and row alternative. Test hubs, isolated documents,
   long Korean titles, duplicate identities and small windows, not only N=5001.
6. **Usability:** developers need affected-path evidence and CLI diagnostics;
   practitioners need comparison/history/owner/review triggers; non-specialists
   need plain-language status explanations and source-linked answers. Validate
   these tasks with people before adding more dashboard metrics.
7. **Distribution:** pin supported dependency ranges, remove unused graph engines,
   add OS packaging/signing, keyboard/screen-reader tests and cancelable scans.
   Keep packaging separate from passing Node unit tests.

Markdown files remain authoritative. Derived indexes must be rebuildable, reflect
deletions, and disclose incomplete scans. Explicit relationships must remain
visually distinguishable from any future inferred similarity links. Neither
retrieval rank nor a dashboard warning is an acceptance decision.

## Verification of this change

Fresh local checks: 599 Python tests passed (one existing fork deprecation
warning), 13 desktop Node tests passed, production build, Ruff, version sync,
JavaScript syntax and whitespace checks passed. The 5,001-record fixture covers
summary ingestion; it is not a UI latency or universal scale guarantee.
Read-only evaluation against the actual OnMaru directory found 24 documents,
46 edges, zero loader warnings and a maximum of 10 direct neighbors. A title
query for Spring matched six records. After the metadata/reader follow-up, all
24 documents yielded 167 sections, with 46 edges and no warnings; before/after
source SHA-256 fingerprints matched. No OnMaru files were edited. Remote
cross-platform CI and fresh GUI accessibility checks have not run in this task.

## Follow-up implementation
The next user-authorized pass replaces desktop scanning with the Python core,
adds transactional local FTS5 section indexes, literal short-Korean/identifier
fallback, source-hash checks and section navigation. Core save validation now
checks supported managed ADR metadata. Moves have read-only link-impact previews
and recompute blockers before mutation. The JavaScript metadata parser is removed.
See workspace-search.md for actual contracts and remaining limitations.

Final follow-up verification: 599 Python tests passed with 89.97% branch coverage, 13 Node tests passed. The 5,001-record fixture now covers index construction and a 50-result search page. OnMaru section search evaluation includes 26 documents and seven source-checked smoke queries; source hashes remained unchanged. These do not establish GUI quality or broad natural-language retrieval quality.
