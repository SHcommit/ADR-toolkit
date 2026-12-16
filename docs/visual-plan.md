# Decision relationship exploration

Question: which recorded decisions connect to the selected decision, and through which explicit relationship?
Evidence: workspace.cjs reads related, supersedes and superseded_by metadata; no inferred edges.
Representation: Cytoscape local canvas with Dagre preset positions, typed directed edges, node selection, zoom/pan, ancestor/descendant focus, and a textual relationship list. Node labels use stable IDs; full titles and paths remain mapped in the document list and reader. No truncation of the document title in the reader.
Empty workspaces explicitly request a directory. All records stay available in the keyboard-accessible list, including duplicate identities excluded from the canvas. No animated particles or unmeasured activity indicators. Offline bundle; no CDN. Narrow windows keep the canvas bounded rather than overflowing the page.
Editing: compare original text before save, temporary file plus atomic replacement. Moving: explicit destination and confirmation, no overwrite, no symlink or root escape; reject Markdown path links for manual review. Directory destination is created when moving a document; bulk folder moves are not supported.

## Glass surface refinement
Full-page Tier 1 surface map: cool base #eef2f7 → translucent navigation with 20px backdrop blur → elevated glass panels → opaque white editor. Accent is blue; no animated backdrop or external asset is needed. Uses the installed web-background-designer surface-recipes CSS fallback (resolver unavailable in the installed bundle). Selects use a custom 16px chevron, 14px trailing inset and 44px text reserve. UI UX database supplied form feedback and visible-focus guidance; select spacing itself is an implementation choice.
Actual OnMaruBE docs/decisions preview loaded 24 records and 46 explicit links without editing its files. Workspace name comes from the selected project path, not a fabricated example.

## Compact workspace correction
User feedback rejected the oversized glass dashboard. Replaced stylesheet rather than stacking more overrides: neutral Linear-inspired chrome, 260px independently scrolling navigation, 32px controls, compact summary strip, 20px heading and smaller graph nodes. Native OS select menus replaced by consistent app popovers with arrow-key/Escape navigation and visible focus. Long root paths use a single-line display with full-path tooltip. White editor remains readable. This supersedes the earlier glass surface direction; blur is confined to popover menus.
