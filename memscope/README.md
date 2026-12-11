# MemScope (working name) - front-end prototype

Interactive C code visualizer. Plain HTML + CSS + JavaScript + GSAP. No build step.

## Run
Double-click `index.html`, or (if Node is installed) run `npx serve .` in this folder.
Internet is needed once for the fonts and GSAP (CDN). Without it the app still works with fallbacks.

## Rename the project
Edit `name` in `js/config.js`.

## Structure
- `css/tokens.css`  colours for dark and light theme (change the identity here)
- `js/trace-builder.js`  documents the SNAPSHOT contract between interface and engine
- `js/examples.js`  6 mock examples (code + prepared steps)
- `js/renderers.js`  one renderer per structure; add a new file/object to support Queue, Linked List...
- `js/player.js`  Run / Step / Previous / Reset / timeline logic
- `js/panels.js`  Output and Debugger
- `js/editor.js`  small built-in editor (can be swapped for CodeMirror 6 later)

The visuals are MOCK: they play prepared traces. The real C engine will output the same snapshots.
