# MUSE. — Design & engineering handoff
**Create what you feel**

MUSE. is a drawing studio where music, motion and art converge. Each world starts with a blank canvas and a brush with its own visual character.

## Start here
Read `AGENTS.md` first, then `SPEC.md` for the original handoff. The approved visual targets cover the D3 identity, homepage, Flow light and Flow dark. The transparent D3 wordmarks in `assets/` are used as supplied. Final vector masters and type selection are pending.

## Codex kickoff prompt
> Read AGENTS.md and SPEC.md and inspect all four approved reference images. Build the MUSE. Phase 1 prototype in this repository, preserving the approved D3 identity and screen compositions. Start with a small real-time Flow rendering proof of concept and verify it against both studio references before expanding. Implement the homepage, theme toggle, progressive creative controls, music upload/playback, actual audio analysis and PNG export. Do not add unapproved features or fetch the YouTube track. Use original procedural demo audio or silence until licensed music is provided. Run tests and build; report deviations and limitations, including renderer fidelity, accessibility and mobile behavior. Keep the app runnable locally and document commands.

## Status
Approved: D3 brand, homepage, Flow light and dark visual references. Proposed for implementation: gestures, controls behavior, routing, engineering stack and responsive adaptations. Pending: final production vector and font choices, soundtrack rights and audio file, actual renderer fidelity. The original handoff provided the approved references. The current milestone is runnable as described below.

## Review the four-world build

On GitHub, open the review file, click **Download raw file**, then open the downloaded HTML in Chrome. All four drawing studios and the homepage artwork run offline. [Open MUSE.html](./Open%20MUSE.html)

The source build uses native ES modules, Canvas 2D, Web Audio and CSS, with no package dependencies. Use Node.js 20 or later.

- `npm run dev` serves the homepage at `http://localhost:3000/`. Studio routes are `/flow`, `/eden`, `/cosmos` and `/aura`. Set `PORT` to use a different port.
- `npm run build` checks the JavaScript and assembles a runnable build in `dist/`. Run `node dist/server.mjs` to preview that build when the development server is stopped.
- `npm run build:offline` regenerates the self-contained `Open MUSE.html` from the current source.
- `npm test` verifies the synthesized audio fixture.

## Drawing

- **Flow** uses silk ribbons.
- **Eden** uses leaves and petals.
- **Cosmos** uses trails and nebulae.
- **Aura** uses luminous loops.

Draw with a mouse or a finger. For keyboard drawing, focus the canvas and use the arrow keys to move, Space to place a mark, and Enter to start or stop drawing. Choose a color, undo a change, clear the canvas, or save a PNG with a 4096-pixel long edge. Clearing can be undone.

Open **Effects** to adjust **Brush width** from 15% to 150%. The default is 100%. The width applies to new strokes and carries through to PNG exports.

Select **Surprise me** to replace the canvas with a new composition drawn in the current world's brush style. Draw over it, export it, or undo the generation in one step to restore your previous drawing.

Each world keeps its own drawing while you switch worlds or toggle light and dark mode. Reloading the page starts a new session and clears those drawings. Save a PNG to keep a copy. The original demo track and locally selected audio can animate the brush details. Audio files stay on your device.

`src/world.js` tracks strokes and undo history and `src/world-brushes.js` paints them. `src/audio.js` manages the shared audio player and analyser. Homepage and thumbnail artwork remain in `assets/` alongside the original generated scenes.

### Drawing review verification

Both builds and the audio fixture test passed. Chromium checks at 1440×900 and a touch-emulated 375×812 covered the four brush styles, drawing with pointer and keyboard, undo and clear, theme switching, drawing retention across routes, ambient playback, and a 4096×2560 PNG export. The standalone HTML also ran with networking disabled.

The brush width check compared fresh strokes at 15% and 100% in all four worlds. It verified keyboard adjustment, unchanged existing marks, and matching stroke widths in the Flow PNG export.

The composition check generated five distinct results per world, restored previous drawings with Undo, and verified touch controls at 320px and 375px in both browser builds.
