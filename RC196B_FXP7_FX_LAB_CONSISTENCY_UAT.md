# RC196B FXP7 — FX Lab consistency UAT

Baseline: supplied RC196B FXP6 V14 GUI Collection ZIP. Original input ZIP remains unchanged. This is a separate build, not a production-ready declaration.

## Changes
- All fifteen non-Multi-Delay V14 faceplates now use identical shell/section grid, common viewport scaling, matching controls, single row of sixteen recorder steps and six transport keys, outlines, numeric knob readouts, and a reserved compact model/extension row. Original faceplate palettes, individual knobs and procedural visualisers retained. Approved Multi-Delay HTML/JS remain byte-identical.
- Panel documents carry offline copies of the shared CSS, common script and bridge (no external font or script fetch needed to initialise). Authoritative source stays in fx-v14-fit.css, fx-v14-common.js and fx-v14-host.js; run python scripts/sync-v14-embedded.py after edits. Stable slot identities drive panel selection. Failed startup or script error falls back to existing live editor; never silently present a static preview. Actual cause of FXP6 Windows startup problem not confirmed without console/browser.
- Controller: Set SOFTEN anchors current reel position, XY-modulated SPEED stays at minimum 1% (manual zero remains valid), PLAY doesn't seek while frozen, AUX parameter response uses its existing smoothing coefficient, unavailable LEGACY filter axes cannot drive inactive parameters. LEGACY manual controls are visually disabled; their underlying saved values retained.
- Chorus VOICES readout shows actual one/two/three voice count. Dream/Chorus/Phase worklet fallback status is surfaced. Compressor main needle reads measured GR (label corrected); numeric output VU remains. DSP algorithms, IDs and routing otherwise preserved, AUX remains on existing editor. Legacy Tape Saturation remains selectable in fallback editor as before. No instrument or transport changes.

## Checks
- Targeted suite exercises actual embedded script, correct face selection, common DOM section positions, live parameter bindings, recorder, and controller edge regressions (see verification/FXP7/targeted-results.txt).
- Legacy FX-ARCH02 test rerun: 8 passed, 1 known stale expectation (three rack slots rather than four). Previously failing AUX soften test now passes.
- Browser executable is missing in this Linux environment; real pixel geometry, runtime startup on Windows and listening not verified. Do not treat DOM fixture as a browser test.
- Subjective Lo-Fi/Tape Sim balancing, Wow & Flutter transition, independent attack/release DSP redesign and worst-case storage stress remain for future work.

## Windows UAT
Close older local server window; extract this ZIP into a new directory and run START_DRONE_MACHINE.bat. Header must identify RC196B-FXP7. Back up project files, because the local server port and browser local storage are shared. Do not overwrite FXP6.

1. Reproduce the reported rack: Multi-Delay, Delometer, Chorus, Spring Reverb. Check all names, CRT artwork, populated axes and knobs, 16 steps in one line and recorder.
2. Select all 16 V14 faces in groups of four. At 1920x1080 and 1280x720 check equal section positions, full panel and exact pointer response. Include Oscillifilter, Tape Sim and Lo-Fi together. An editor fallback warning means the V14 face failed, rather than a silent blank.
3. Listen to a short loop through each parameter, MIX and bypass. Check SOFTEN at maximum, SPEED modulation, frozen PLAY and Smooth Return/Ping Pong. Confirm AUX still wet-only, AUX soften gradual, and saved projects reopen correctly. 
4. If any panel displays the fallback warning, screenshot it and capture the browser DevTools Console (F12). Retain the original FXP6 for rollback.
