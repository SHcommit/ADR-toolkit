# Graph UX correction and skill research

Checked GitHub pages on 2026-12-16 (rounded repository stars, not individual skill ratings):

| Repository | Stars shown | Relevant material | Limit |
|---|---:|---|---|
| https://github.com/anthropics/skills | 208k | frontend-design: deliberate information hierarchy and two-pass critique | General UI, not graph scaling engine |
| https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | 164k | typography, chart/UX guidance and explicit accessibility checks | Tokens and library choice cannot determine graph scope |
| https://github.com/vercel-labs/agent-skills | 36k | web-design-guidelines: keyboard, focus, virtualization and UI audits | General interface audit, not edge-routing algorithm |

Popularity does not certify graph readability. No claim is made that these are specialist graph skills. Source review supports a stronger scope/validation contract rather than replacing one library with another.

Current implementation removes global canvas rendering in favor of a selected document with direct typed links, full titles and six neighbors per page. Inverse/duplicate links to the same document share a row with all directions preserved. Sidebar filters do not erase contextual neighbors. Large-data loading still reads the directory into memory; neighborhood pagination alone does not solve filesystem scale. Next work: indexed adjacency, virtualized sidebar, lazy bodies, cancellable bounded traversal, measured 1k/10k fixtures.

Canonical Agent-toolkit skill updated in its source repository; installed cache and generated exports were not hand-edited. Toolkit export and complete verification remain pending because that repository contains ongoing unrelated changes.

## Meaning-first representation update
The 5,001 fixture is a load test, not a product threshold. Choose representation by the reader question, density and trustworthy grouping. Current UI provides module grouping from explicit metadata/directory, direct-neighbor views, and user-switchable connection lines/relation rows (a small direct-neighbor heuristic chooses the initial view, not a complete semantic classifier). Actual OnMaru scan: two grouping values, lazy document read verified, max six visible neighbors, no page overflow at 1440/700/390. Fixture scan: 5,001 documents, 5,001 edges, 669 ms on this machine, 1,202,628-byte summary payload. Not a universal performance guarantee.

G6 collapse/expand: https://g6.antv.vision/en/manual/behavior/collapse-expand/ . Sigma.js (12.3k GitHub stars at review) targets thousands of nodes: https://github.com/jacomyal/sigma.js . Graphology is graph data/analysis infrastructure: https://github.com/graphology/graphology . helix-skills-graph is a skills-visualization application, not a verified popular specialist skill (0 stars observed): https://github.com/cassidythilton/helix-skills-graph . No new specialist agent skill with verified 10k+ stars was established in this search.
