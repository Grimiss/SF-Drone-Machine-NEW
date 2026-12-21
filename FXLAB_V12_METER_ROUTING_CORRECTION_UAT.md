# FX Lab v1.2 — Meter/Routing Correction UAT

## Scope
This is a targeted correction of the FX Lab v1.2 Meters/Output build, not a redesign. All six approved FX DSP implementations, approved module cards and 165 original assets are retained.

## Confirmed root cause
The prior playback and STOP/PAUSE code called `fxLab.output.disconnect()` without a destination. This removed the *metering* connection as well as the reader connection, leaving FX Lab OUTPUT meters dark. The fix adds `routeFxLabProgram(i,destination)` to disconnect only the old program-audio destination, preserving the separate analyser tap on the persistent FX Lab output. This also narrows one potential source of accidental shared-graph interruption; it is not a comprehensive overlapping-reader fix.

## Visual change
Both INPUT and OUTPUT meters now have 28 LEDs per channel; LED columns and the output fader extend to 350px and sit alongside the unchanged six-module grid. The actual meter samples remain from the existing per-channel Web Audio `AnalyserNode` taps. No new meter DSP or artificial displayed signal was added.

## Output LEVEL and state
The existing output fader's DSP is `postFx.gain`, set by `outputGain(outputLevelDb)`; its supported range is -infinity (-60 dB slider floor) to +6 dB, with a 0 dB new-instance default. The LAB master intentionally bypasses the whole FX chain **and the fader** while OFF. Therefore the fader will *not* change audio if the screenshot reads `LAB BYPASSED`. The screenshot's approximately -21 dB value may be an explicitly stored setting; it is not proof of a wrong default. Previously saved values are intentionally retained; enable LAB, disable the individual modules and move the fader to test gain. The OUTPUT meter branch now survives LAB bypass and program-destination switches.

## Important unresolved architectural trade-off: post-PAN INPUT meters
The verified current recorded-track topology is:
recorded source -> EQ/FILTER -> FX Lab INPUT meter -> FX modules -> FX Lab output fader -> OUTPUT meter -> rotation gate -> track level -> track PAN/BALANCE -> AUX/global rack.

Thus INPUT meters measure the **true audio entering FX Lab**, but they are **pre-PAN**. The requested post-PAN INPUT meter behaviour cannot be described as the true FX Lab input without changing that topology. Moving PAN ahead of FX Lab would change stereo processing, feedback/tails, and existing sound; a separate post-PAN monitoring branch could show the pan but would no longer measure FX Lab input. Per instruction, neither potentially disruptive change has been made in this targeted UAT. The current INPUT meters WILL NOT respond to track PAN position; this requirement is pending explicit architecture approval.

## Testing
Unit: 1,028 passed, 30 historical failures (no increase). Node syntax checks passed. Original 165 audio/image/font asset bytes identical to baseline. ZIP CRC verified. Windows listening and pixel-perfect visual inspection not executed in this environment.

### Windows UAT checklist
1. Extract the whole ZIP and start via `START_DREAM_TEST.bat`. Use a fresh browser tab if older files are cached.
2. Load a recorded mono track and open its FX Lab. Confirm 28-LED L/R INPUT and OUTPUT bars and the long LEVEL fader.
3. With LAB OFF, confirm both meter pairs show actual audio and output fader does **not** affect bypass audio.
4. Switch LAB ON, turn all six modules OFF, set LEVEL to 0 dB. Change LEVEL to -6, +6 and -infinity; check actual audio and post-fader meter response.
5. Enable the reverb/delay, STOP/PAUSE, confirm tails persist and OUTPUT meters remain responsive.
6. Repeat across all four tracks; confirm saved output settings load independently.
7. PAN test: note that INPUT meter is pre-PAN, by design pending separate approval; avoid interpreting it as a regression.
8. Check dragging FX Lab, reordering FX modules, master bypass and DREAM FREEZE, and listen for clicks.

## Rollback
The untouched baseline is `Drone_Machine_FXLab_v1_2_Meters_Output_UAT.zip`; the older STAB-01 archive is also unchanged. This new ZIP is a separate candidate.

## Changed files
- `fourtrack-wireframe.js`: selective FX Lab output routing, preserving meter analyser connections.
- `fxlab-phase1-ui.js`: 28 LED segments, expanded output gain label markings.
- `fxlab-phase1.css`: full-height side meters and fader.
- `tests/unit/fxlab-phase1.test.js` and `tests/unit/fxlab-tail-continuity.test.js`: replaced obsolete connection-spelling assertions with routing-preservation assertions.
- `tests/unit/fxlab-v12-meter-routing-correction.test.js`: new regression checks.
