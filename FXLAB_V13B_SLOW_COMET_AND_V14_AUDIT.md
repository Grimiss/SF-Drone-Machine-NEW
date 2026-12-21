# GRIMISS Sound Factory — safe checkpoint: ultra-slow Multi-Delay and comet trails

## Build scope and baseline
- Baseline: `Drone_Machine_STAB02_Background_Transport_UAT.zip` (complete standalone Windows build).
- This build is a **Multi-Delay refinement**, not an implementation of Drone Machine v1.4 Phase 1.
- STAB-02 and the earlier accepted CHAOS & FREEZE build remain separate rollback archives.

## Changes made
1. `fxlab-tap-editor.js` — BALL SPEED slider now uses a piecewise calibrated mapping: at 0% = 0.02x, 25% ≈ 0.1414x, 50% = 1x, 75% = 2.5x, 100% = 4x. This retains 1x as the familiar centre setting, provides approximately 12.5 times slower motion than the old 0.25x minimum, and does not modify physics velocity vectors or time-stepping.
2. `fxlab-phase1.js` — session speed normalisation now accepts values as low as 0.02x, retaining older saved speeds exactly.
3. `fxlab-tap-editor.js` — trails now retain up to 25 sampled points; each displays up to 24 independently tapered segments. Newest segments are wider and brighter, older segments narrow and fade. Trails do not affect physics or audio parameters.
4. `fxlab-tap-editor.css` — subtle glow on trail segments.
5. `tests/unit/fxlab-slow-comet-refinement.test.js` — three focused tests covering endpoint calibration, persistence and comet construction.

### Tests
- New focused tests: 3/3 pass.
- Full unit suite: 1,045 passed, 30 pre-existing failing tests, 1,075 total.
- No added failing unit tests relative to previous baseline (1,042 passed, 30 failed).
- Windows browser animation/audio UAT remains pending. No actual listening test was conducted.

## v1.4 Phase 1 audit — not yet implemented
The attached `DRONE MACHINE v1.4 — PHASE 1` specification demands these two architectural checkpoints, in order:

**A. Shared parallel FX Lab.** Existing code uses `fxLabAudio = Array(4)` and `FXLAB.create(...)` per track, with serial routing in `fxlab-phase1.js` `routeOrder()`. `startPlaybackTrack()` sends each track via `trackOut.connect(fxLab.input)` and later into the track LEVEL and PAN. These four per-track serial instances would need replacing with one shared instance per effect, individual stereo AUX3 sends per source, six independent input matrices, wet-only effect returns, and a monitored shared FX return. This is NOT a safe UI-only change. Legacy per-track FX presets also need an explicit deterministic migration rule.

**B. Closed-lid tracks 5–8.** The existing `.control-cover` outside face is at `visual/refinement.css`, and the cover open/close behaviour is managed by the existing cover controls and scripts. Only the closed outer face should receive the new four-strip analogue mixer; the open-lid panels, recording control and cassette remain intact. New channels must have persistent Web Audio nodes and be unaffected by lid animation. Temporary test sources only; no mAMB, DS-9 or GMC-9000 integration in Phase 1.

## Why v1.4 was not marked complete
The Phase 1 spec requires verified stereo send matrices, 48 functioning route switches, live source channels, eight-channel mute/solo, integration and regression audio tests, and backward-compatible session migration. None of that can honestly be certified by this Multi-Delay refinement. An untested mass rewire would risk losing the four-track tape audio and approved effects. This checkpoint deliberately leaves existing routing intact.

## Quick Windows UAT
1. Open FX Lab and enable MULTI-DELAY.
2. Confirm all balls start stationary in a fresh session.
3. Set BALL SPEED to far left: motion is nearly imperceptible (0.02x) after throwing or CHAOS.
4. Check 50% = 1.00x; far right = 4.00x.
5. Throw individual balls and observe that new coloured comet trails taper behind them.
6. Check CHAOS/FREEZE, panning, feedback, playback, STOP, PAUSE and reopening the editor.
7. Save/reload a session with a low speed to verify persistence.

No approved DSP algorithms, Global FX, tape transport, cassette media or closed-lid controls were intentionally changed.
