# FX LAB v1.3a — Windows UAT (checkpoint, not full v1.3)

## Scope
From `Drone_Machine_FXLab_v1_2_Mono_Fader_Fix_UAT.zip`:
- INPUT and OUTPUT metering now show a single 28-segment combined-channel peak (MAX of measured L/R peaks). The actual stereo audio graph, individual stereo analyzers and all six DSP algorithms are untouched.
- Full-height OUTPUT LEVEL fader and its live dB readout are retained. The nonfunctional printed scale beneath the fader is removed.
- v1.3a labels in the FX Lab header and footer.

Changed: `fxlab-phase1-ui.js`, `fxlab-phase1.css`, new `tests/unit/fxlab-v13a-meter-presentation.test.js`, this report.

## Tests
- Unit suite: 1,032 passed, 30 historical failures (1,062 total); no new failures versus the preceding 1,029/30 baseline.
- Focused v1.3a unit tests: 3/3 pass.
- JS syntax: passed.
- Real Chromium/Windows audio and graphical verification: NOT performed. Local and data URL navigation blocked by execution environment.

## Windows UAT — gate before v1.3b
1. Extract this ZIP fully and run the existing Windows launcher (`START_DREAM_TEST.bat`).
2. Play a stereo source with energy first on left only then right only. INPUT meter should respond to either channel without changing sound/stereo balance.
3. Switch LAB OFF; set output fader to 0 dB, -6 dB, +6 dB and -infinity. Confirm audible unity, ~half amplitude, ~double amplitude and silence. OUTPUT meter must follow the fader.
4. Repeat with LAB ON and all individual modules OFF; verify that gain and meters continue working.
5. Inspect full-height meter/fader layout; there must be exactly one INPUT and one OUTPUT LED bar, no L/R labels, no printed fader-scale row, and a live dB readout.
6. Verify four tracks have independent meters, settings and output faders; load and save an existing session.

No gesture recording, six-ball visuals, global gesture speed or other v1.3b–v1.3e features have been added. The approved design requires checking v1.3a on Windows before proceeding. The original v1.2 ZIP and STAB-01 should be retained for rollback.
