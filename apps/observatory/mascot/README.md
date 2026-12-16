# Bookmark

Render-only mascot from the supplied bookmark reference. The Sculta source
uses millimetres, Z up, with a 36 × 48 × 8 mm body and four face and fold
parts. The GLB uses metres. Parts overlap intentionally for display.

From this directory run Sculta 0.4.7 with
`sculta eval --strict --json --scene --out bookmark.glb bookmark.sculta`.
After installing the app's development dependencies and Playwright Chromium,
run `node render.mjs` to bake bookmark.png. Set UI_CHROMIUM_EXECUTABLE to
select another local Chromium binary. Only the transparent PNG ships in the
renderer. Sculta and Three.js are not loaded by the app.
