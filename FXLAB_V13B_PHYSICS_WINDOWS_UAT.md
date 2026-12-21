# GRIMISS FX LAB v1.3b — Six-Ball Physics XY UAT

Based on the earlier accepted v1.3b Integrated Taps ZIP. This is a new test checkpoint, NOT an acceptance claim. Historical STAB-01 and prior ZIPs are untouched.

## Changed
- `fxlab-tap-editor.js`: one embedded square, six draggable/throwable numbered balls; coloured traces; REC loop, LIVE return and BALL SPEED; the physics keeps running when the editor is closed after being opened once.
- `fxlab-ball-physics.js` (new): bounded timestep, elastic wall and equal-mass ball collisions; saved position interpolation and loop-boundary crossfade.
- `fxlab-tap-editor.css`: square CRT surface and compact controls, matching FX Lab industrial styling; same two-by-three module layout.
- `fxlab-phase1-ui.js`: removes only the Multi-Delay FEEDBACK slider (replaced by per-ball Y); original TIME, SPREAD and MIX remain.
- `fxlab-phase1.js`: six independent feedback return gains, without changing delay times, pans, output boost or other five algorithms; migration for old shared FEEDBACK and persistent physics/recording state.
- `fourtrack-wireframe.js`: fast per-tap parameter updates while running, distinct from whole FX Lab reconfiguration; periodic session persistence; rebind on state loads.
- `index.html`: loads new simulation helper before tap editor.
- `tests/unit/fxlab-v13b-tap-editor.test.js`, `tests/unit/multidelay-wet-output.test.js`: tests revised for new approved design.

## Controls
- X: each tap's pan (-100% to +100%).
- Y: per-tap feedback (0% to 100%, internally capped at 0.55 return gain per voice; with six 0.145 tap amplitudes, worst-case closed-loop return <=0.4785). The playable centre range 0.065–0.935 is remapped to the full 0%–100% feedback range, so the bottom wall reaches zero and top wall reaches maximum safe feedback. PAN is similarly remapped to hard left/right at the walls.
- Drag then release quickly to throw. Balls reflect at edges and exchange momentum on collision. No friction.
- BALL SPEED: 0.25x–4.00x changes simulation speed without resetting positions/velocities. Prepared for a future Global Gesture Speed multiplication; global control not yet implemented.
- REC: start recording, press again to loop the six trajectories; LIVE returns to active physics without deleting recording. MAX continuous capture 15 min / 18,000 20 Hz frames to bound memory.
- TIME/SPREAD/MIX: controls retained. XY pan takes full-range precedence over the earlier SPREAD scaling of static pan; SPREAD continues to scale each tap's slow pan movement. The source v1.3a implementation did not use SPREAD to change delay times, so no unapproved time-distribution remapping was introduced. Tap times and levels remain in session state, though not exposed on this version's XY surface.

## Known limits / tests to perform on Windows
- Real-time Web Audio listening and live browser UI were **not verified** in this environment. Prior accepted effects are not automatically approved after adding the new feedback routing.
- Verify all six balls respond audibly, especially high-feedback combinations and fast throws. Listen for unusual gain buildup or clicks on loop wraps.
- Verify TAP physics continues after closing/reopening the editor and that save/reload restores tap positions, velocities, speed, and recorded loop.
- Verify four different tracks have separate state. Confirm LAB OFF and OUTPUT LEVEL still work, and other five effects sound unchanged.
- The global gesture-speed override and the remaining five playable visuals are intentionally not included in this v1.3b checkpoint.
- Physics is a 40 ms independent scheduler, not an AudioWorklet. Control values are smoothed on the Web Audio side. It keeps running after the editor is closed once initialized.

## Tests
- New targeted physics tests: 5 passed.
- Final full Node suite: 1,037 pass / 30 historical failures / 0 new failures. See status in accompanying report.
- No Windows listening verification has been performed.
