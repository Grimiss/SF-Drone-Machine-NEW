# Sound Factory — FX Architecture Stage 1 (FX-ARCH-S1)

Reference: FX Lab v1.4 Shared Parallel — FX-UI-01, 24 November 2026.
Status: Windows UAT; no Windows listening approval yet.

## Delivered
- Versioned eight-track state: three serial insert slots per track (24 total), empty-slot pass-through, stable instance IDs.
- Independently-instantiated original FX Lab TREMOLO only, including approved rate law, stereo LFOs, drift and square-wave smoothing; no other five processors created per slot.
- Individual enabled/bypass, wet/dry MIX and existing TREMOLO RATE / DEPTH / SHAPE / STEREO parameters.
- Serial reordering with drag-and-drop and click arrows; retains instance identity/settings, with a brief gain-ramped reconnection.
- One shared rack editor. FX buttons for tape tracks 1–4 and lower-cover mixer tracks 5–8; active-state indicator.
- Independent per-instance interactive waveform, FREEZE / UNFREEZE, RESET, EVOLUTION SPEED, retained when editor closes. Control evolution is independent of canvas rendering.
- New dedicated filter on each test-source track 5–8; existing tape-track filters untouched.
- Persistent insert graph on tape playback and 5–8 test paths, preserving separate tape recording/PCM path, old AUX1/2 paths and shared-parallel compatibility during Stage 1.
- Saved settings in regular app state and indexed tape snapshot; restores older tapes as empty racks.
- Existing test tape auto-load unchanged.

## Changed source files
fxlab-phase1.js; fourtrack-wireframe.js; index.html; visual/v14-closed-lid-mixer.js.
New: fx-inserts-stage1.js; fx-inserts-stage1-ui.js; fx-inserts-stage1.css; tests/unit/fx-arch-stage1.test.js.
Updated six legacy structural assertions in: tests/unit/fxlab-phase1.test.js, tests/unit/fxlab-v12-meter-routing-correction.test.js, tests/unit/v14-shared-parallel-mixer.test.js, tests/unit/rc180bl-stereo-presentation.test.js, tests/unit/rc180bs-time-stretch.test.js. No other production assets were intentionally altered.

## Automated test results
Baseline FX-UI-01: 1,092 passed, 30 historical failures, 1,122 total.
Stage 1: 1,098 passed, 30 historical failures, 1,128 total; 6 new tests all pass. No new unit-test failures.
The six updated legacy assertions reflect the deliberate addition of inserts between track pan and the existing shared FX/AUX outputs.
Local Chromium navigation to both file:// and localhost was blocked by environment policy; no complete-app browser screenshot, no real-time DSP benchmark, and no Windows listening test have been conducted.

## Windows checklist
1. Launch the build as you normally launch the supplied Sound Factory ZIP. Open a saved test tape. Make sure its normal playback, STOP, FRS, AUX1/2, old shared FX Lab, Global FX and meters still work.
2. Click the new FX button on each tape track 1–4. A THREE-SLOT FX RACK should open with FX1–FX3 EMPTY. With all slots empty, sound must be unchanged.
3. Select MODULATION → TREMOLO in FX1, adjust RATE / DEPTH / SHAPE / STEREO / MIX, and toggle ON/OFF. The sound should change through only this track's insert.
4. Put another TREMOLO in FX2 and FX3, with distinct RATE/DEPTH settings; reorder using arrows and drag-and-drop. Check settings follow the effect instances and no clicks/dropouts occur.
5. Try the waveform's FREEZE, UNFREEZE, RESET and EVOLUTION SPEED; close/open editor to confirm the effect continues playing.
6. Open the lower mixer cover; click FX on tracks 5–8, enable built-in TEST, adjust individual TREMOLO racks and FILTER, then mute/solo/fader. No test oscillator should turn ON automatically.
7. Save tape, close and relaunch, and restore the tape. Verify eight racks, slot order, individual MIX, ON/OFF and evolution state.
8. Record a new tape pass with inserts enabled, then bypass inserts on playback; verify the recorded PCM was not printed with Tremolo. Try Internal Bounce and verify original behavior.
9. Stress all 24 slots with TREMOLO and 5–8 test oscillators; note CPU, audio glitches, startup delays and memory. This is a Windows test requirement, not an already measured result.

## Stage boundary and limitations
- Only TREMOLO algorithm is available in this Stage 1 editor; all other algorithms and selectable AUX processors are for Stages 2 and 3.
- Original Shared Parallel FX Lab and AUX3 still operate for backward compatibility at this stage; they will be retired from normal operation in Stage 2 after compatibility validation.
- Drag reorder uses a short smoothed gain transition. It has not yet been auditioned on Windows; repeat with high-level test signals.
- Stage 1 evolution provides independent continuous RATE/DEPTH variation and a manual waveform gesture; it is not a universal gesture recording system.
- No eight-track hosted instruments, no Morphoscope, no modulated mikroSEQ reverb, and no stem export were introduced.
- Browser real-time audio load (especially 24 active instances) is unverified. Stage 1 is ready for UAT, not yet release-certified.

## Next action
Wait for user Windows Stage 1 approval before proceeding to Stage 2 (existing effects migration and selectable AUX).
