# GRIMISS Drone Machine — FX LAB v1.0 PHASE 1 — Windows UAT (NOT ACCEPTED)

Source: DM-P06R-PC04-TS55, Phase 0 approved.
FX Lab operates on recorded-track playback only by design. Live input and the recording path do not pass through FX Lab.
No Print to Tape or automatic bounce. No Phase 2 interface/physics/gestures.

## Files changed
- `fourtrack-wireframe.js`: per-track FX Lab ownership, read/write bridge, post-EQ normal playback insertion, versioned SAVE/LOAD snapshot.
- `index.html`: Phase 1 module/script/style loading and UAT build label.
- `fxlab-phase1.js`: six native Web Audio effects and independent per-track dry/wet chains.
- `fxlab-phase1-ui.js`, `fxlab-phase1.css`: small per-strip FX LAB ON/OFF, EDIT, and MIX; one six-effect test editor.
- `tests/unit/fxlab-phase1.test.js`: migration, isolation, insertion and persistence tests.

## Audio path
Recorded PCM -> existing playback BufferSource -> Source Gain -> Tilt EQ -> HP/LP FILTER -> FX Lab -> Rotation Gate -> LEVEL -> PAN -> meters/AUX1/AUX2 -> shared global rack -> Master.
FX Lab is NOT used on getUserMedia, recording AudioWorklet, recording monitoring, PCM writes, or destructive bounce. The already-separated wind/scrub reader routes remain unchanged (without FX Lab) in this checkpoint.

## Effects and DSP
- Flange: native modulated short delay with bounded feedback.
- Multi-delay: six independent stereo panned taps, bounded feedback/delay time.
- Reverb: compact four-feedback-comb algorithm with damping (not four expensive convolution engines).
- Chorus: three independent stereo modulated-delay voices.
- Tape Saturation: nonlinear WaveShaper with oversampling, variable drive, low-pass tone and compensated gain.
- Phaser: four cascaded all-pass BiquadFilters with LFO and bounded feedback through 1ms DelayNode.
All effect modules have individual ON/OFF, parameters, and MIX controls. Master Lab MIX is a real parallel dry/wet crossfade. Control changes smooth using AudioParam setTargetAtTime.

## Lifetime, tails, and changes
Lab DSP graphs are persistent per track and are independent of disposable AudioBufferSourceNodes. Reader replacement does not reset FX Lab settings. Effects are connected in the fixed Phase 1 order; reordering, gesture/physics, INTERLINK and advanced UI are intentionally excluded.
Effects' internal delay/reverb nodes remain alive while the AudioContext exists. On STOP, the old track output nodes are disconnected by the pre-existing reader lifecycle, so tails need not remain audible after STOP. Tail decay through a continuing playback source is supported.

## Persistence
Per-track `fxLab` objects are normalised on startup and saved in existing local preference state. Each SAVE TAPE snapshot explicitly includes an independent `fxLab` object for each track. LOAD TAPE restores it and updates existing audio owners. Old tapes lacking it get safe, bypassed defaults. Recorded PCM is not modified.

## Checks performed
- All new JavaScript: syntax checks pass.
- New focused tests: 6/6 pass.
- Full unit suite: 983 pass / 30 fail. TS55 baseline: 978 pass / 29 fail. Six new tests pass, one legacy direct-EQ-to-rotation-gate structural assertion fails because FX Lab intentionally sits between those nodes. Other 29 failures match the existing TS55 baseline. Do NOT claim a regression-free full suite.
- Headless browser component smoke test: four track strips appear; one modal displays six effect modules; effect toggle updates state.
- Browser real OfflineAudioContext test: all six algorithms rendered finite audio. Four simultaneous FX Labs tested with 1 second of recorded-like PCM at 24 kHz in bypass, dry (MIX=0), light and heavy 24-effect modes. No NaNs, PCM unchanged; output bypass RMS 0.03005203846, MIX=0 RMS 0.03005203840. Processing times 221–279ms in this offline browser fixture; these are NOT real-time CPU performance measurements.
- Full Windows/hardware/browser playback and real-world CPU/audio glitch measurements: NOT yet performed.

## Windows UAT checklist
1. Load recorded audio on TRK1–4; verify each FX LAB ON/OFF and MIX. Compare OFF with MIX=0.
2. Toggle each of six effects in the EDIT panel, sweep parameters and hear genuine changes; verify no clipped spikes.
3. Verify independent track controls: change TRK1 only, verify TRK2–4 unchanged.
4. Play all four tracks with effects active; assess CPU, glitches, feedback and gain.
5. Verify EQ/FILTER, LEVEL, PAN, AUX1/AUX2 and Global FX work normally.
6. Restart playback/change loop/REV/speed; check state persists and switching is acceptable.
7. SAVE TAPE/LOAD TAPE, verify four independent Lab states return; test loading older tapes.
8. Record while another recorded track uses FX Lab; confirm new input recording is clean and FX Lab is never written into PCM.
9. Wind/scrub remain unchanged and do not pass through FX Lab in Phase 1.

STATUS: UNACCEPTED WINDOWS UAT CHECKPOINT. Stop for explicit Phase 2 approval.
