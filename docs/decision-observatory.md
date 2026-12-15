# Decision Observatory

## Product and evidence

The workspace is a local Electron companion, separate from the dependency-free Python CLI. Markdown and Git remain canonical. This first implementation opens a directory, recursively reads Markdown, filters by text/status/directory, lays out explicit relationships with Dagre and D3, and displays original text. Refresh rereads files; it is not a live watcher. No files are moved, rewritten, uploaded, or automatically accepted.

AWS recommends ownership, preserving superseded decisions, regular reviews and a central decision log: https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/best-practices.html . Its process records context, decision and consequences and treats accepted decisions as immutable: https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html . Google also describes ADRs as explanations of architectural choices: https://docs.cloud.google.com/architecture/architecture-decision-records . These are published practices, not evidence that every large company uses one template.

## Open source choices

- MADR (https://github.com/adr/madr): structured writing reference; keep existing toolkit templates.
- adr-tools (https://github.com/npryce/adr-tools): lightweight text and lifecycle reference.
- Dagre (https://github.com/dagrejs/dagre): directed layered layout, including cycle handling, rather than a force simulation that changes position while reading.
- D3 (https://github.com/d3/d3): SVG rendering and interaction; it does not infer architectural dependencies.
- Electron: local folder selection and isolated filesystem bridge. Follow https://www.electronjs.org/docs/latest/tutorial/security . Renderer has no Node access, no remote content, no arbitrary filesystem IPC, no new windows and no permission grants.

Grafana inspires observable review signals; TradingView inspires a persistent exploration workspace; Toss inspires readable hierarchy and restrained interaction. This is not an integration with those products. No arbitrary decision-quality score is calculated.

## Writing and organizing

Choose a stable root such as `docs/decisions`. Small projects should keep a flat directory; larger projects may use `platform/`, `product/`, and `security/` folders by bounded context. Use globally unique stable IDs when linking across folders. Never encode mutable acceptance status in directory names. Preserve accepted and superseded records where existing links can find them. Propose moves with an old/new path map and inbound-link review before applying them.

The companion accepts freeform Markdown, Nygard-style context/decision/consequences, existing MADR, and team-defined headings without forcing conversion. Missing metadata is shown as Unspecified. Supported metadata is the toolkit's flat scalar/block-list subset, not general YAML. Inline YAML arrays and nested mappings are not supported. Duplicate IDs and unresolved explicit links become review signals; unrelated prose is not a confirmed dependency.

Existing CLI creation and validation retain their current contract. Companion compatibility does not imply freeform or nested files pass strict CLI validation. Do not silently normalize imported documents. An importer and configurable CLI writing profiles require a separate compatibility design.

Writers should explain the actual problem, constraints, considered alternatives (including keeping the current solution where realistic), evidence, tradeoffs, dissent, consequences and a concrete reconsideration trigger. Scale depth to the decision; never invent three alternatives merely to fill a table. Distinguish observations from assumptions, link experiments and production measurements, and preserve the author's language. A draft can be incomplete; explicitly describe missing evidence rather than fabricating it.

## Desktop architecture and limits

Main process selects and reads a root; preload exposes only open and refresh. Symlinks, hidden directories, node_modules and files larger than 1 MiB are skipped. Original text is inserted as text, never executed as HTML. Root selection grants read access to its subtree; choose the ADR directory rather than an entire home directory. Large repositories need pagination, bounded traversal and cancellation before production rollout. Duplicate IDs are kept in the list but excluded from the graph to avoid ambiguous edges.

UI uses a dark navigation rail, white reading surfaces, neutral borders and a single primary graph. Graph edges retain relation types in the data; a typed visual legend, ancestor/descendant focus, zoom, keyboard graph navigation and compact mobile graph remain follow-up work. Current graph scrolls within its panel and offers keyboard activation of nodes.

## Run and verify

Requires Node/npm and a desktop session:

```sh
cd apps/observatory
npm ci
npm test
npm run build
npm start
```

Select a real ADR directory. Browser preview (`npm run dev`) shows the interface but cannot access files without the desktop bridge. There is no fake dataset presented as a real workspace. Packaging/signing, file editing, move previews, audit history, Prometheus/Grafana export and automatic watchers are not yet implemented.

## Editing and graph update

The companion now supports Markdown editing and local atomic replacement with an original-text conflict check. It also moves individual documents into relative destination paths, creates destination directories, refuses overwrite and rejects symlink/root escapes. Markdown path links trigger a manual-review block rather than being silently broken. This is document relocation, not bulk directory renaming. External concurrent writes between the comparison and replacement remain a filesystem race; use Git for recoverable history.

Graph exploration now uses bundled Cytoscape with Dagre positions, explicit relationship labels, pan/zoom, fit, selected ancestor/descendant focus and a textual relationship list. Full titles are mapped in the document list and reader; graph nodes use IDs. These updates supersede earlier read-only and zoom/focus limitations above. Packaging, automatic watching, bulk directory moves and CLI custom profiles remain outstanding.
