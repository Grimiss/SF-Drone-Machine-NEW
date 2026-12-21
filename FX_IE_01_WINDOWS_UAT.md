# Sound Factory — FX Lab v1.4 — FX-IE-01 Windows UAT

## Baseline
- Untouched source: `Drone_Machine_v1_4_MD02c_Test_Tape_Autoload_UAT.zip`.
- SHA-256: `9cbbc8f9da6963698148a13da8eabad2ead8c3b7ca35760fcce5a6d610bfbf28`.
- MD-02c six-ball Multi-Delay remains unchanged, including its physics source, CSS and six delay DSP.
- Shared-parallel signal matrix, eight route switches and per-effect RETURN control retained.

## Changes
- `fxlab-evolution.js` (new): five autonomous evolution controllers, direct in-module visuals and mouse interaction, motion FREEZE/UNFREEZE, independent speed, live audio parameter updates, once-per-6s shared save, hidden-window visual suspension.
- `fxlab-evolution.css` (new): compact built-in visual/control styling in existing 2x3 modules.
- `fxlab-phase1.js`: persistence schema for five evolution states; fresh shared-parallel defaults ON; new targeted `driveEvolution()` callback applying existing effect parameter code without rebuilding the effects or changing their DSP algorithms.
- `fourtrack-wireframe.js`: evolution parameter bridge, persistence and loading synchronization. Tape engine and recorder unchanged.
- `fxlab-phase1-ui.js`: embeds new panels and removes AUDITION from the five affected effects. Retains ON/OFF, routing, RETURNS, FX sliders; differentiates Reverb AUDIO FREEZE from motion FREEZE.
- `index.html`: adds script and stylesheet, no change to the main Drone Machine layout.
- `tests/unit/fx-ie-01-evolution.test.js`, `fx-ie-01-runtime.test.js`: 9 new focused tests.
- Two prior tests updated where they asserted now-obsolete defaults and AUDITION presence; no existing test removed.

## Mappings and controls
- Phase/Flange: drag around iris changes RATE; radial distance changes DEPTH; hold Shift while dragging or scroll wheel for BLEND. FEEDBACK and MIX unaffected. Bounded slow modulation around saved RATE/DEPTH/BLEND.
- Reverb: drag horizontally to change COLOUR, vertically to change DAMP; Shift-drag radially or scroll wheel to set SIZE. Reverb AUDIO FREEZE remains a distinct control. Slow bounded SIZE/COLOUR/DAMP evolution; DREAM reverb engine unchanged.
- Chorus: drag nearest one of three discs. They independently orbit visually, but their mean position controls the EXISTING shared RATE and DEPTH. VOICES remains discrete and untouched. No per-voice DSP invented.
- Tape Sat/Comp: drag the left half of the panel for DRIVE and right half for COMP; Shift-drag/scroll to adjust TONE. Sound algorithm unchanged; bounded ±3–4% ambient variation.
- Tremolo: drag horizontal for RATE, vertical for DEPTH, Shift-drag/scroll to adjust STEREO. Existing selected SHAPE drives waveform rendering; SHAPE does not change autonomously. The second line approximates stereo phase offset.
- All five: ON for newly initialized shared-parallel sessions; LIVE; EVOLUTION SPEED 50%, 0–100%, with 0 stationary. Existing explicitly saved OFF, frozen and parameter values preserved. FREEZE holds current DSP parameters (not audio buffers) and keeps manual editing available. UNFREEZE merges into autonomous evolution over about 2 seconds.
- Evolution controllers run independently of editor visibility. Only paint/render updating is suppressed when hidden. Each module has at most one controller and one 60 ms timer; all five share a single six-second state-save throttle.

## Tests
- New focused unit/runtime tests: 9/9 passed.
- Full unit suite: 1,076 passed / 30 existing historical failures / 1,106 total; 0 new failures.
- Syntax checks passed on changed JavaScript.
- Source hashes verified unchanged for `fxlab-tap-editor.js`, `fxlab-ball-physics.js`, `fxlab-tap-editor.css`, DREAM, Chorus and Phase/Flange AudioWorklet processors.
- Complete app in headless Chromium timed out; no full browser-audio or visual layout verification.
- Windows listening, CPU and extended audio-stability testing: NOT PERFORMED. These are UAT requirements, not passed results.

## Known limitations / deviations
- Visual evolution is bounded slow oscillation instead of full physical simulation for all five modules. It does not implement gesture recording or a global speed override.
- Chorus exposes three separately draggable visuals but underlying RATE/DEPTH remain common, consistent with approved DSP.
- Tape reel dragging is a directional control represented by reels; angular-inertia/reel flick physics was not added. Phase/Flange iris uses angular positioning but no sustained post-flick momentum beyond its own ongoing oscillation.
- Reverb SIZE is adjusted by wheel/Shift-drag, rather than an independent dedicated size handle.
- Tremolo random-shape waveform is a visualization approximation, not a display of exact random modulation samples.
- Five effects newly default ON in a **new** shared-parallel session; older explicitly saved OFF values persist.
- Audio may still be affected by earlier unresolved intermittent full-track audio-loss issue. This checkpoint did not modify or diagnose that issue.

## Windows checks — test one effect at a time
1. Open FX Lab. Confirm five panels alongside the unchanged six-ball Multi-Delay, all inside the existing 2x3 grid.
2. Phase/Flange: drag iris angle/radius and Shift for BLEND; FREEZE then move. Check sound and RATE/DEPTH/BLEND sliders.
3. Reverb: drag orb, Shift-drag or wheel SIZE. Confirm motion FREEZE never toggles the separate AUDIO FREEZE.
4. Chorus: drag each of the three discs; confirm shared RATE and DEPTH vary, VOICES unchanged. Check sound smoothness.
5. Tape Sat/Comp: manipulate both reels; Shift-drag or wheel TONE. Listen for unexpected gain pumping.
6. Tremolo: drag rate/depth, Shift for stereo, test each existing SHAPE; check no clicking or loss of stereo.
7. For EACH: adjust EVOLUTION SPEED to 0, 5, 50 and 100%; FREEZE, manual adjust, UNFREEZE, listen for clicks and verify saved frozen state restores.
8. Close FX Lab while playing, then reopen: movement must have continued and no duplicate controllers should be created.
9. Toggle track routing LEDs 1–8 and per-effect RETURN; confirm original shared-parallel audio behavior.
10. Check MD-02c Multi-Delay, auto-loaded tape, tape recorder, Global FX and Master to confirm no changes.

STOP after FX-IE-01. Each effect is pending independent user approval; do not start cosmetic redesign.
