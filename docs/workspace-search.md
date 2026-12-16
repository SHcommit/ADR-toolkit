# Shared workspace core and local section search

Observatory scans and validates supported metadata through the same Python core
used by the CLI. Electron invokes it asynchronously over process arguments/stdio;
there is no local listening port. Python 3.10+ and SQLite 3.35+ with FTS5 trigram
are required. For source builds, set `ADR_TOOLKIT_PYTHON` to an executable path if auto-discovery of
`python3`/`python` does not select the intended runtime. Packaged builds include a private Python runtime and ignore this setting.

## PDF evidence

The source runtime needs pypdf from `apps/observatory/packaging/pdf-requirements.txt`.
Read-only PDFs use page numbers in place of Markdown line numbers in the local index.
Unchanged content hashes allow reuse of extracted text. Limits are 64 MiB, 500 pages
and 4 million extracted characters per PDF. Encrypted or malformed files can be skipped.
Image-only files have no searchable body. No OCR or remote processing runs.

Relative inline Markdown links to indexed PDFs create `pdf_link` edges.
PDF text can create `mentions` edges for up to 200 distinct ADR numbers, with
the first page of reference. A citation alone establishes neither approval nor replacement.

## Actual contracts

- Markdown remains authoritative. The core reads nested Markdown, including README
  reference documents, skips hidden/node_modules/template paths and symlinks, and
  reports unsupported frontmatter. It uses the existing CLI subset parser rather
  than a second JavaScript implementation. It does not implement arbitrary YAML.
- Core save validation protects ADR identity/status/replacement links and validates
  supported managed ADR metadata with `schema.validate_frontmatter`. Freeform
  documents remain editable; unsupported imported headers must be preserved.
  This is metadata validation, not full repository constraint/compliance checking.
- SQLite stores content hashes, metadata and heading sections. Changed documents
  replace their chunks transactionally; removed/moved files lose obsolete chunks
  on refresh. A failed scan leaves the previous complete index transaction intact.
  Every refresh still reads the source files; this is not a filesystem watcher.
- Indexes are disposable and must be outside the source workspace. Electron uses
  its user-data cache with a canonical-root hash. A cache cannot be reused for
  another root or an incompatible schema. Query connections are read-only.
- Scans are bounded at 20,000 records, 256 MiB input, 1 MiB/document and 30,000
  directories, with process timeout and 10,000 indexed sections per document.
  Queries have a three-second SQL budget and move previews return at most 100 blockers. The bridge caps JSON output at 32 MiB.
  These are resource guards, not a claim that every workspace below them is fast.

## Search and evidence

Whitespace-separated terms combine with AND within a section plus its title,
path and ID. Query syntax is literal, not user-provided SQL or FTS operators.
Terms of three or more characters use trigram FTS5/BM25; short terms use literal
substring checks. Short-only queries scan candidate chunks, so their cost grows
with index size. Korean particles can match by substring; morphology and synonyms
are not implemented. camelCase and snake_case originals and split terms are
indexed together. Symbols such as `C++` retain literal matching semantics.

Exact ID/path matches are explicitly prioritized before BM25 (ascending FTS5
score). One best matching section per document is returned, with at most 50
documents per page. Results include section heading, section/match line, snippet,
matching reason and source content hash. UI snippets are plain text, not HTML.
Clicking a result opens its section. If the source hash has changed since the
snapshot, the read is refused. A clean selection retries once after refreshing.

Status/folder filters narrow searches. Historical statuses remain visible and
are labeled in the reader, with a replacement link when explicitly recorded.
No semantic similarity links, acceptance decisions or automatic status changes
are generated. On macOS and Windows the desktop listens for Markdown and PDF file events outside editing. Use Refresh after Git branch changes or missed events.
the UI discloses snapshot freshness. Pending query responses are sequence-checked
so an older query cannot replace a newer result.

## CLI examples

The cache directory below must be outside the selected workspace:

```sh
python3 skills/adr-toolkit/scripts/adr.py workspace scan --root /path/to/docs --cache /path/to/cache/docs.sqlite --json
python3 skills/adr-toolkit/scripts/adr.py workspace search --root /path/to/docs --cache /path/to/cache/docs.sqlite --query '결제 retry' --json
python3 skills/adr-toolkit/scripts/adr.py workspace move-plan --root /path/to/docs --source choice.md --destination platform/choice.md --json
```

`workspace` is an optional document navigation contract. Existing strict `search`,
`related`, `validate`, `status` and `supersede` contracts remain available. The
existing `doctor` diagnoses config/frontmatter/lock health; it does not verify
installed skill hashes. No `adr core` or `adr skill sync` command is provided.

## Safe move preview

The read-only plan shows source/destination and blocking references with file/line.
It checks no-overwrite/root/symlink rules, inbound Markdown/reference links,
outgoing relative links affected by a folder change and Wiki-link ambiguity.
Conservative warnings block moves; code-like Markdown can require manual review.
It does not repair links or promise complete Markdown grammar support. The UI
shows a preview before confirmation, and mutation recomputes the plan and checks
expected source content again. App operations are serialized and carry workspace
identity. Filesystem replacement by an independent concurrent process remains
a race-hardening limitation; bulk moves and multi-file rollback are not available.

## Evaluation

`scripts/evaluate_workspace_search.py` accepts an explicit JSON array of cases:

```json
[
  {"query":"ADR-0042","kind":"exact-id","relevant":["0042-choice.md"]},
  {"query":"undocumented question","kind":"no-evidence","relevant":[]}
]
```

Run it with `--root`, `--cache` and `--cases`. It reports Recall@5/@10,
MRR@10, NDCG@10, no-answer retrieval correctness and p50/p95 **core query** time,
excluding process startup/IPC/UI. It verifies scanned-source hashes before/after.
These are retrieval metrics; no-answer retrieval does not measure an LLM's ability
to abstain. Human relevance labels and broader user questions are still required.

Read-only OnMaru smoke evaluation on 2026-12-16 used seven source-checked cases:
six expected-document queries and one absent-evidence query. It surfaced an exact-ID
ranking error (README mentions preceded the ADR), which was fixed with exact-match
priority and regression coverage. After the fix all six expected documents ranked
first, and the absent query returned no documents. This small, author-labeled smoke
set is not a human-validated natural-language benchmark. It covered 26 documents,
including two README references previously excluded; original hashes matched.

Embeddings, hybrid retrieval and RAG
remain follow-up work. Add them only against explicit requirements and measured
failures of this local baseline.
