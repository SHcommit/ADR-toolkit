# Explore and review existing decisions

Start with the reader's question: what was decided, why, what applies here,
what changed, or what needs review? Choose an answer format before a renderer.

## Evidence and retrieval

1. Discover the existing directory and writing conventions. Preserve freeform
   material; label missing metadata rather than silently normalizing it.
2. Use CLI `search` for precise lookup and `related` before drafting a new ADR.
   State query, scope and filters. Read candidate source documents before
   answering; a match or relationship does not establish architectural compliance.
3. Separate current accepted decisions, historical superseded rationale, proposals,
   and unclassified notes. An old decision can still explain history but must not
   be presented as a current instruction.
4. Cite file path and heading for every decision claim. Distinguish documented
   rationale, inferred interpretation, and unknowns. Do not manufacture ownership,
   dates, dependency edges, or acceptance from similar text.
5. If no results exist, say where you searched. Empty results are not evidence that
   no decision was made. For workspace search, check the index after branch or
   external edits, relax filters, and try individual terms when the words might
   span sections. Inspect the full source before combining separate matches.
   Report the revised scope. Never choose among duplicate replacement IDs by
   position. Ask for missing context only after inspecting sources.
6. If Observatory confirms a save or move but indexing fails, verify the target
   on disk and retry indexing only. Do not repeat the mutation. If the outcome
   is unknown, compare the working tree with the expected change first.

## Representation and organization

- Lookup: ranked list with matched evidence and status. Comparison: option table
  with drivers, accepted downside and unknowns. History: explicit supersession
  chain. Graph: selected document and direct links with readable full titles.
- Use module/directory summaries for overview only when source evidence supports
  those groups. A folder is organizational evidence, not a semantic cluster.
- Choose lines or rows from the task, visible density, title length, hubs and
  available space; total record count alone is never a representation threshold.
  Bound rendered nodes, labels and text alternatives, and show hidden counts.
- Before moves, show source/destination, ID collisions, inbound path links and
  affected generated indexes. Do not imply ID-link stability repairs path links.
- Preserve strict CLI lifecycle rules. Desktop text editing is not lifecycle
  validation; editing a status field is not an approved acceptance workflow.

## Search evolution gates

The desktop uses optional `workspace scan/search` for local section text search
with literal Korean/identifier matching and SQLite FTS5/BM25. See
`docs/workspace-search.md` in the source repository for limits. Strict CLI `search`
is a separate contract. Embeddings and RAG are not available.
Build an evaluation set of real questions and expected source sections before
choosing a new retrieval backend. Measure Recall@k, ranking, latency, index size,
update/delete freshness and no-answer behavior, including Korean and identifiers.

For broad document lookup in a source checkout, use the actual workspace command:
`python skills/adr-toolkit/scripts/adr.py workspace scan --root <documents> --cache <external-cache.sqlite> --json`,
then `workspace search --root <documents> --cache <external-cache.sqlite> --query <question> --json`.
The cache must be outside the selected source directory. Inspect returned sections
and status; refresh after source edits or branch changes. Never treat snapshot
results as proof that the source is current. Core query timing excludes process
startup and UI latency; small smoke evaluations are not broad retrieval benchmarks.

Start with local lexical retrieval when it solves the questions. Add embeddings
only for measured semantic misses; compare hybrid retrieval on the same queries.
Keep originals authoritative and index data disposable. Never upload private
documents to an embedding/LLM service without explicit scope and authorization.
Any generated answer must cite supporting sections, expose uncertainty, and
avoid making acceptance or supersession decisions on the user's behalf.

## Monitoring checklist

- Start at the requested project. Respect an explicit directory, then ADR_DIR,
  .adr-toolkit.json adr_dir and docs/decisions. Check established alternatives
  such as docs/adr before offering broader scope. Report the path actually read.
  Avoid indexing unrelated guides and agent instructions. The CLI workspace
  scan takes the exact directory. Resolve it before invoking the scan.
- Distinguish all Markdown from identified decisions. Count proposals, accepted,
  superseded, deprecated, missing dates and unresolved links separately.
  Current status grouped by recorded date cannot reconstruct transitions.
- For each high-impact review candidate give its path and heading, affected
  consumers, recorded rationale, strongest contrary evidence, replacement chain,
  unknowns, and the next check. Cite an owner only if actually recorded.
  A 365-day accepted decision is a review prompt. An undated record has unknown
  age. Verify source and current constraints before proposing a lifecycle change.
- Rank by distinct explicit neighbors in either direction, excluding ambiguous
  IDs. Report the count, not an invented importance percentage. Terms extracted
  from titles and body text and declared tags support discovery only. Never write
  inferred edges, move files or change status as part of monitoring.
- Offer a folder tree on request. For moves preview incoming and outgoing links,
  path collisions and unresolved references before seeking confirmation.
