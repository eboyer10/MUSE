# MUSE. — Phase 1 product specification

## 1. Brand and visual system
Name: MUSE. (period required). Tagline: Create what you feel; visual lockup uses spaced uppercase. D3 is the single source of truth: sculptural, overlapping M/U, expressive S/E, large period. Use the supplied raster extraction initially; a reviewed vector master is pending. Display type: refined editorial serif; UI: clean modern sans. Proposed temporary choices for non-logo text: Instrument Serif and Inter, subject to visual review and license verification. Never use these to recreate the logo.

| Token | Hex |
|---|---|
| Ivory | #F9F6EF |
| Sand | #E9DDC9 |
| Moonstone | #DDE1EE |
| Lavender | #C9B9E8 |
| Dusty Rose | #DAB5BE |
| Deep Fig | #6A3B56 |
| Midnight Ink | #1B1526 |
| Muted Gold | #C9A86B |

Light UI: ivory/blush surfaces, deep fig labels, luminous art. Dark UI: midnight backdrop, ivory labels, luminous violet/blue/magenta artwork. Studio art colors are independent from brand tokens. Maintain contrast even over moving artwork using stable translucent surfaces or scrims. Suggested UI baseline 16px, 44px touch targets, 8px spacing grid; adapt to reference rather than impose a generic component library. Use measured contrast, not just assumed palette contrast.

## 2. Homepage
Reference 02 is authoritative. Full-width flowing art in pale pink, lavender, gold and ivory; centered D3 wordmark, spaced tagline, editorial sentence “A creative space for feeling and imagination.” Primary action “Begin the experience”; secondary “Explore the worlds”; previews Flow, Eden, Cosmos, Aura. No top-left logo on initial hero. Show compact sticky logo when hero lockup leaves viewport; show on interior screens, linked home. Music remains silent until explicit user interaction. Menu provides meaningful destinations; do not implement a nonfunctional profile icon (accounts out of scope). Begin opens Flow directly for MVP; Explore scrolls to worlds. Flow opens studio; other worlds labeled Coming soon, not dead clickable cards. Retain preview artwork as a visual target; source image regions may be used for provisional previews, not as whole-screen backgrounds. Mobile: stacked previews, readable copy, no horizontal overflow.

## 3. Flow studio
References 03 and 04 are approved visual targets. Full-bleed living artwork, compact D3 top-left, no horizontal divider beside it. Sparse header utility controls: sound, explicit sun/moon theme toggle and menu; no account feature. Bottom dock: play/pause, track label, waveform, elapsed/duration, volume, creative tool buttons and save. Advanced controls collapsed on arrival. Match dock styling and relative positions in both themes; keep control meanings consistent. Use actual tool labels in tooltips and accessible names. No introductory text overlay once creating. Optional first-use hint “Move to shape the flow” fades after first interaction and is dismissible.

### Gestures (proposed)
- Move: gently bend the local flow field; no permanent marks required.
- Click/tap: inject a localized pulse of color and particles.
- Drag: continuously shape ribbons along the pointer path. Touch equivalent; avoid page scroll only on canvas.
- Hold: gradually amplify local energy; cap intensity and decay on release. Prevent duplicate tap pulse after long hold.
- Keyboard: focus canvas, arrow keys move virtual brush, Space injects pulse, Enter toggles shaping; equivalent accessible controls available.
- Without input: continuous slow evolution; reduced motion mode pauses or simplifies continuous motion and avoids flashing.

### Progressive disclosure (proposed)
Three compact tools: Effects (texture, movement speed), Color (palette/swatches and custom color), Energy (audio sensitivity). Open only one panel at a time; Escape or outside click closes; focus returns to trigger. Display current values; provide sensible defaults and reset within panels. Movement = animation speed; energy = audio responsiveness, not duplicate controls. On mobile use accessible bottom sheet above dock. Add fullscreen/presentation mode only if it works; Escape restores controls.

### Theme behavior
Visible sun/moon toggle, accessible name and state. Switch UI and art lighting together, preserving simulation state, chosen colors, track/time and gestures. Light remains default on first visit (proposed); persist explicit preference locally. Crossfade around 300ms unless reduced motion. Do not regenerate composition merely to switch theme.

## 4. Music
Desired inspiration: mystical Celtic melodies, ethereal vocals and peaceful ambience; original video https://www.youtube.com/watch?v=F46ltKD-TQM. Permanent track deferred; availability and rights unverified. Do not fetch or bundle it. Demo can use an original synthesized ambient loop (no copying existing music) or silence; label clearly. Accept user-selected audio via file picker (MP3/WAV and browser-supported formats), process locally with object URL and revoke old URLs. No network upload. Handle unsupported files, decode errors, autoplay restriction and unavailable audio gracefully. Use one player across routes; begin may start demo audio only after gesture, and user can immediately pause/mute. Actual analyser FFT low/mid/high bands drive flow amplitude, ribbon deformation and particles respectively; smooth envelopes and clamp peaks. Waveform reflects actual analyser data, not a fake prerecorded animation. Silence still permits independent creative interaction. Test with known audio fixture; do not assert vocal detection from generic frequency analysis.

## 5. Rendering proof of concept
Proposed stack: Vite, React, TypeScript, Three.js/WebGL shaders, Web Audio API, CSS variables, optional Framer Motion. Confirm compatible versions during setup. First implement a procedural ribbon/flow-field renderer, layered translucent surfaces, smooth gradients, gold filaments and restrained particles. Compare against both approved Flow references. Static art may be an explicitly labeled fallback, not the primary renderer. Aim for graceful movement, no generic neon blob or screensaver. Use device-pixel-ratio cap, adaptive resolution, cleanup GPU resources and animation frames, handle context loss, and provide low-power/static fallback. Keep drawing model independent from UI/theme. Target smooth 60fps on capable desktop; measure on available hardware, report actual performance and optimize rather than claim untested results.

## 6. Export and privacy
Save generates PNG of current artwork only, without interface chrome; target 2560px long edge or best supported safe size. Preserve aspect ratio and visual state; report export errors; handle WebGL capture explicitly. File name muse-flow-YYYYMMDD-HHMMSS.png. No account, cloud collection, telemetry or personal audio upload in Phase 1. Local storage only for preferences. Collection is future scope; do not expose a misleading active navigation item.

## 7. Acceptance criteria
- Homepage has no duplicate upper-left logo initially; sticky logo appears after central lockup leaves viewport; interior logo links home. Compare desktop screenshots to references.
- Source-derived D3 wordmark used in both themes; no substitute font. No divider next to studio logo.
- Begin reaches working Flow studio; advanced panels are closed initially. Each displayed control performs its named action. Future worlds clearly indicated.
- At least move, tap, drag and hold produce visibly distinct live changes; canvas evolves without input. Keyboard and touch equivalents work.
- Theme changes preserve artwork state and audio playback position; explicit preference persists after reload.
- User audio file plays, pauses, seeks (if exposed), changes volume, and drives measured visual response. Invalid file yields readable recovery. No automatic playback before gesture.
- PNG export opens as an image without UI; confirm dimensions. No external user audio transmission.
- Keyboard focus, labels, reduced motion, contrast (WCAG AA target), mobile layout and touch input tested. No horizontal overflow at 375px; desktop checks at 1440px and 1920px. Use responsive layouts, not scaled screenshots.
- Build passes, smoke tests cover route, panels, themes and export; report browser/device coverage and unresolved defects.

## 8. Implementation sequence
1. Scaffold app and renderer experiment; compare light/dark visual fidelity before building more screens.
2. Implement approved homepage and navigation with extracted logo.
3. Integrate gesture engine, progressive controls and theme state.
4. Integrate audio upload/demo and analyser; verify actual reactivity.
5. Implement export, responsive behavior and accessibility; test and document.
6. Provide a runnable local preview and screenshots, then iterate with designer before publishing.

## 9. Explicitly deferred
Eden, Cosmos, Aura interactive engines; personal gallery; account/profile; permanent soundtrack; production vector master and final typeface selection. No publishing until asset rights, audio rights, visual fidelity and name clearance are reviewed. The name MUSE. has not been trademark-cleared.
