# GRIMISS SOUND FACTORY — FX LAB v1.2 Windows UAT

## Baseline and rollback

This is a separate test release based exactly on `Drone_Machine_FXLab_Tremolo_FastRate_UAT.zip`. No original baseline ZIP was modified.

- FX Lab Tremolo FastRate SHA-256: `fc98bd23cbb2ecfadd6eb0c2298b3ae6f038c20901735d1bd3c9be8ae3ea85cc`
- Historical STAB-01 SHA-256: `9a0b3ec39ecfb47e609db231fd2c947ae57f28dcf3dc005b1b8a2e0f8fb10856`
- All 165 existing media/font assets were byte-identical to the immediate baseline.

## Changes

- Stereo pre-FX INPUT peak analysis and post-output-fader OUTPUT peak analysis, with independent L/R analyser taps, dB bargraphs, decay, peak hold and clip indication.
- Stereo-linked post-FX output gain from absolute silence at the -infinity endpoint to +6 dB; default 0 dB unity; smoothing via Web Audio parameter automation.
- FX Lab master ON for new/unspecified states, with individual effects all OFF by default. Saved master OFF respected.
- Full master bypass bypasses BOTH effect chain and post-FX level fader. Effect-module OFF retains its prior tail logic while Lab remains ON.
- Saved FX chain order applied to the actual audio graph; drag module by heading to change the order. Existing module identities and parameters retained.
- Independent level, meters, state, and order for all four tracks. Meters do not persist; output gain does.

Existing six DSP effect algorithms and their parameter mappings were not altered. Original recording, tape-loop, transport, cassette mechanics, Global FX, Filtoscill and Delometer were not altered.

## Modified files

`fxlab-phase1.js`, `fxlab-phase1-ui.js`, `fxlab-phase1.css`, `fourtrack-wireframe.js`; updated historical unit tests for newly approved ON/bypass semantics, added `tests/unit/fxlab-v12.test.js` and `tests/browser/fxlab-v12.spec.js`. This report is new.

## Automated verification

- New v1.2 Node tests: 6/6 passing (gain maths, state, chain order routing, independent taps, UI wiring).
- All Node unit tests: 1,025 passed; 30 pre-existing failures. Zero additional failures compared with previous UAT.
- JavaScript syntax: passed.
- Browser/Windows audio: NOT completed here. Local headless Chromium execution failed; browser cases are provided for use on Windows.

## Windows test instructions

1. Extract the entire ZIP and run `START_DREAM_TEST.bat` (Python's local server on http://localhost:8000). Open in Chrome or Edge.
2. Load a known stereo tape and press PLAY. Open TRK1 FX LAB. INPUT L/R should respond to that track before effects.
3. Enable one or more effects. Observe that OUTPUT L/R are post-FX and respond to the LEVEL fader. At 0 dB, levels should be unity; at -6 dB output should be about half; at +6 dB approximately double; at -infinity, output must be silent.
4. Turn LAB OFF. Both output meters and audio should show unprocessed unity-level bypass regardless of fader setting. Turning LAB ON restores effects and fader.
5. With LAB ON, use a reverb/delay and press STOP. Existing tails should continue as before. Switching LAB OFF should fully bypass them; switching a single module OFF with LAB ON should follow earlier tail-release behaviour.
6. Drag a module by its title/head area to a new slot. Verify its visual position and audible chain order. Test a different order for each track. Watch for clicks, silence, tails and lost settings during reordering.
7. Save tape/session, reopen, and verify the master state, module order and OUTPUT LEVEL restore. Test an old tape with LAB OFF to ensure OFF is respected.
8. Repeat on all four tracks, reverse/half-speed, 30 minutes continuous playback where practical.

Optional browser tests: install the existing project test dependency (`npm install`, requiring Internet on Windows), then `npm run test:browser`.

## Unverified risks / limitations

- The prior shared FX Lab playback-reader output reconnection issue in `fourtrack-wireframe.js` has **not** been altered; reader overlap/tail continuity must still be confirmed by live listening.
- Drag reordering reconnects a small part of the existing FX graph synchronously; a rare transition click or interrupted tail cannot be ruled out without audio capture under load. DSP nodes and their internal state are preserved.
- Meter bargraph clipping shows digital full-scale peaks. No limiter is added. The meters read channel peak samples, not perceived loudness or LUFS.
- This UAT intentionally retains the current FX Lab six-module arrangement rather than redesigning the grid.
