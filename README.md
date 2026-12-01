# MUSE. — Design & engineering handoff
**Create what you feel**

MUSE. is an immersive creative sanctuary where music, motion and art converge. The first release should let a visitor shape luminous generative art through sound and gesture, without an account or a complicated toolset.

## Start here
Read `AGENTS.md` first, then `SPEC.md`. The four images in `references/` are the approved visual targets, in order: D3 identity, homepage, Flow light, Flow dark. D3 supersedes all earlier logo explorations and any approximate lettering in the screen mockups. `assets/` contains transparent raster wordmarks extracted from that D3 source, recolored to the approved palette; these are provisional, not a final vector master. No font substitution or redraw without review. The source reference remains authoritative.

## Codex kickoff prompt
> Read AGENTS.md and SPEC.md and inspect all four approved reference images. Build the MUSE. Phase 1 prototype in this repository, preserving the approved D3 identity and screen compositions. Start with a small real-time Flow rendering proof of concept and verify it against both studio references before expanding. Implement the homepage, theme toggle, progressive creative controls, music upload/playback, actual audio analysis and PNG export. Do not add unapproved features or fetch the YouTube track. Use original procedural demo audio or silence until licensed music is provided. Run tests and build; report deviations and limitations, including renderer fidelity, accessibility and mobile behavior. Keep the app runnable locally and document commands.

## Status
Approved: D3 brand, homepage, Flow light and dark visual references. Proposed for implementation: gestures, controls behavior, routing, engineering stack and responsive adaptations. Pending: final production vector and font choices, soundtrack rights and audio file, actual renderer fidelity. The original handoff provided the approved references. The current milestone is runnable as described below.

## Review the four-world build

On GitHub, open the review file, click **Download raw file**, then open the downloaded HTML in Chrome. All four worlds and their artwork are embedded in the file and run offline. [Open MUSE.html](./Open%20MUSE.html)

The source build uses native ES modules, Canvas 2D, Web Audio and CSS, with no package dependencies. Use Node.js 20 or later.

- `npm run dev` serves the homepage at `http://localhost:3000/`. Studio routes are `/flow`, `/eden`, `/cosmos` and `/aura`. Set `PORT` to use a different port.
- `npm run build` checks the JavaScript and assembles a runnable build in `dist/`. Run `node dist/server.mjs` to preview that build when the development server is stopped.
- `npm test` verifies the synthesized audio fixture.

`src/flow.js` and `src/flow-2d.js` draw the homepage ribbons using art-directed spline paths, layered pigments and highlights. `src/world.js` handles studio artwork and interaction. `src/audio.js` owns the single media element, original ambient loop and analyser. `src/app.js` connects the renderer and audio to navigation and controls. Uploaded audio stays in memory behind a browser object URL. The explicit theme choice is stored locally when supported.

The two D3 wordmark files are used as supplied. The homepage and four studios use generated artwork based on the supplied visual direction with separately rendered interface text and controls. The 4096×2304 delivery images are upscaled from the generated masters. The renderer animates the images with parallax, localized deformation, light and particles driven by gestures and audio analysis. Studio PNG exports have a 4096-pixel long edge. The interface uses system fonts pending final type selection.

### First milestone verification

Build and fixture test passed. Chromium smoke checks at 1440×900, 1920×1080 and a touch-emulated 375×812 covered navigation, canvas gestures and keyboard input, progressive panels, theme persistence, local WAV playback and decode recovery, actual audio-driven artwork changes, reduced motion, and a 2560×1600 PNG export. Calculated worst-case ink contrast on the studio control surfaces is 8.13:1 in light and 14.52:1 in dark.
