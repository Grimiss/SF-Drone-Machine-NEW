# FX-UI-01 — Hardware-inspired Visual Redesign (development UAT)

Baseline: `Drone_Machine_v1_4_FX_IE_03_Persistent_Motion_UAT.zip`. Rollback is the **unchanged uploaded baseline ZIP**; no changes were made in place to that ZIP.

## Implemented
- Added `fxlab-hardware-ui.css`, scoped to FX Lab, for graphite-metal chassis, hardware-styled sliders, eight evenly spaced routing switches, meter rails, six equally sized module shells and horizontal oscilloscope screens.
- Reorganised existing parameter elements (without recreating input handlers) into Interactive Evolution, Manual and bottom MIX groups.
- Renamed Multi-Delay's visible BALL SPEED label to EVOLUTION SPEED (its underlying speed mapping is unchanged).
- Added an isolated Multi-Delay RESET control that restores the original six ball positions, clears accumulated trails and resets their movement velocity, keeping LIVE/FROZEN mode and audio buffers untouched.
- Removed the visible REVERB AUDIO FREEZE control; opening FX Lab explicitly disengages a previously audio-frozen Reverb state.
- Preserved existing physics/DSP code in `fxlab-evolution.js`, `fxlab-evolution-physics.js`, `fxlab-phase1.js`, `fxlab-ball-physics.js`.

## Files changed
- `index.html` — load new stylesheet.
- `fxlab-phase1-ui.js` — grouping, header, Reverb audio-freeze UI handling.
- `fxlab-tap-editor.js` — isolated RESET and speed-label text.
- `fxlab-hardware-ui.css` — new scoped visual rules.
- `tests/unit/fxui01-hardware-layout.test.js` — five new targeted tests.

## RESET exact semantics
- Phase/Flange, Reverb, Chorus, Tape Sat/Comp, Tremolo: retain existing FX-IE-03 RESET logic, including its existing choice to leave FROZEN mode (no modifications to physics code).
- Multi-Delay: restore the original six ball locations; zero their current velocity, clear trails and redraw. Does not change effects parameters, delay PCM, delay buffers, routing or speed. Preserves frozen state.

## Known deviations / limitations
- This is a CSS/layout-first implementation, not an image-perfect reproduction. The reference mock-up was not used as a static image layer.
- The existing first five interaction mechanisms retain their previous canvas algorithms and drawings; the new identical recessed backgrounds are CSS, and canvas drawing may paint over them. They were not artistically redrawn because functional physics was protected.
- Equal-width recessed displays require a rectangular presentation of the previously square Multi-Delay physics area; its normalised XY mapping remains unchanged, but perceived on-screen physical motion should be checked carefully.
- Full browser visual screenshot / integrated UI automation was **not completed**: headless Chromium timed out loading the full application. Do not treat visual fidelity or Windows listening as confirmed.
- The legacy Reverb AUDIO FREEZE parameter remains in the underlying implementation for compatibility, though its visible control is hidden.

## Automated tests
- Baseline FX-IE-03: 1,087 pass / 30 historical failures.
- FX-UI-01: **1,092 pass / 30 historical failures / 0 newly failing**.
- Five new dedicated UI structure/tests pass.
- No claim of Windows audio or visual acceptance.

## User Windows acceptance checklist
1. Open FX Lab at your normal 1672x941 desktop application resolution; check no horizontal clipping or scroll, and all six cards have even boundaries.
2. Compare colour palette, control cap appearance, meter LEDs, header and frame against mock-up.
3. Verify all six 1–8 routing switches fill their card width and work.
4. Check all six LCD/CRT areas are the same visible width/height; inspect Multi-Delay ball trajectories in its rectangular viewport.
5. Check the FREEZE / RESET controls and EVOLUTION SPEED placement on all modules.
6. Verify sliders, including MIX at the bottom of each card, update the same DSP values as before.
7. Check Multi-Delay RESET, LIVE/FROZEN persistence, and unmodified delay sound.
8. Check that Reverb no longer has a separate visible AUDIO FREEZE control; verify ordinary reverb sound on loading an old session.
9. Close and reopen FX Lab and test audio movement continues in the background.
10. Listen to all six effects individually, then together, for audio glitches or changed levels.

STOP at FX-UI-01 until Windows feedback. No other DSP or eight-track integration work authorised.
