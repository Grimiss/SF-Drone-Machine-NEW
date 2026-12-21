# FX-IE-02 — Physical Interaction Enhancement — Windows UAT

## Baseline and scope
Based on unmodified FX-IE-01 Integrated Evolution UAT ZIP (SHA256 `f0b78d2e4aae597553422a931ecc7b6075581b1ee2cdf28a347a05ce70a9a5a7`). Rollback kept separately.

Only five evolution controllers were changed. The finalised Multi-Delay and its files, FX DSP worklets, tape transport, recording, shared parallel routing, FX Lab topology, AUX and Global FX have not been changed.

## Diagnosis
Previous controls applied absolute pointer coordinates to DSP parameters. On pointer release they returned toward a sinusoidal animation rather than transferring actual gesture velocity. Chorus positions were averaged together, making independently moving discs feel mechanically coupled. The previous renderer did not have independent angular velocities or spring displacement.

## Physical models
`fxlab-evolution-physics.js` contains two small CPU-side, time-bounded models: independent signed angular velocity + friction + weak ongoing autonomous drive for Phase/Flange, Chorus, Tape Sat/Comp; and damped elastic spring displacement for Reverb and Tremolo. Pointer capture and a 100 ms rolling history transfer release velocity. Stationary release does not generate a throw. Each selected object is excluded from autonomous motion while held. 60 ms headless controller ticks remain independent of canvas paint. Simulation steps are limited to <=25ms, with total frame gap bounded to 150ms. The simulation does not run in AudioWorklet.

At 50% evolution speed, autonomy is deliberately gentle. 0% disables autonomous movement. Live dragging remains immediate; FREEZE stops physical evolution and allows static manual parameter adjustment. UNFREEZE blends the frozen audible parameter values back into the physical modulation over approximately 1.4 seconds.

## DSP mapping (all percentages, bounded to 0..100)
- PHASE / FLANGE: flywheel absolute angular velocity + bounded angle influences RATE (up to ~23 percentage points); iris radius influences DEPTH (~22pp); bounded sine of angle influences BLEND (~9pp). No negative DSP RATE.
- REVERB: elastic vertical displacement influences SIZE (~22pp) and DAMP (~23pp); horizontal displacement influences COLOUR (~23pp). DSP reverb FREEZE remains separate.
- CHORUS: three independent disc angular velocities affect one shared RATE (~20pp); relative disc phases affect one shared DEPTH (~26pp). No per-voice DSP invention; VOICES stays manual.
- TAPE SAT / COMP: left and right reels independently affect DRIVE and COMP (each up to ~9pp around baseline); relative rotation affects TONE (~4pp). MIX stays manual.
- TREMOLO: elastic horizontal displacement controls RATE (~24pp); vertical displacement affects DEPTH (~27pp); combined displacement affects STEREO (~22pp). SHAPE and MIX stay manual.

All values use approved existing parameter inputs via `driveEvolution`, with no audio worklet changes. The motion rates/sensitivities are provisional and require Windows listening refinement.

## Changed files
- `fxlab-evolution.js`: manual gesture capture, independent physical states and visuals, freeze/unfreeze, parameter mapping, timer save coordination.
- `fxlab-evolution-physics.js` (new): independent rotational and elastic physics, stable bounded time stepping, velocity estimation.
- `fxlab-phase1.js`: backwards-compatible optional motion-state normalisation for the five effects only.
- `index.html`: loads physics helper before evolution controller.
- Two FX-IE-01 tests: correct previous assumptions to new independent physical interaction; tests preserved, not deleted.
- `tests/unit/fx-ie-02-physics.test.js` (new): five tests for angular wrap, stationary release, bounded motion, persistence and interaction contracts.

## Automated tests
Baseline: 1076 passed / 30 pre-existing failed (1106 total).
FX-IE-02: 1081 passed / the same 30 pre-existing failed (1111 total). No new failures.
JavaScript syntax: checked. Windows listening: NOT performed. Full real-browser audio: NOT performed.

## Individual Windows checks
1. PHASE / FLANGE: drag circularly clockwise and anticlockwise; flick, stop, reverse, adjust radius. Verify RATE/DEPTH and BLEND changes and no audio clicks.
2. REVERB: stretch orb on horizontal and vertical axes; slow pull versus fast flick; release and listen to gradual rebound. Confirm movement freeze and audio FREEZE are independent.
3. CHORUS: spin each of the three discs independently in opposite directions. Observe whether untouched discs continue their previous movement. Listen to shared RATE/DEPTH modulation; verify VOICES and MIX.
4. TAPE SAT / COMP: spin left reel and right reel independently in both directions; check DRIVE versus COMP and gain stability. Verify MIX and RETURN.
5. TREMOLO: drag/stretch wave in two axes, flick and release; check elastic rebound, stereo movement, selected SHAPE and original click protection.
For EACH: set EVOLUTION SPEED 0%, 10%, 50%, 100%; test LIVE/FREEZE/FROZEN dragging/UNFREEZE; close/reopen FX Lab; save/load frozen and live state; ensure eight routing buttons and RETURN function.
Finally: run all six effects together (including protected Multi-Delay) and verify no audio gaps and no persistent memory/CPU growth.

## Remaining limitations
Actual modulation quality, parameter smoothness, UI hit-target comfort and full-app startup remain unverified on Windows. Shared chorus DSP RATE/DEPTH cannot provide three independent audio modulation lanes without an unapproved DSP change. Saved sessions created before FX-IE-02 have no motion state and initialise safe default physical positions. Current live performance is autonomous, not a recorded gesture.

**STOP CONDITION:** FX-IE-02 complete; do not implement unrelated FX features or cosmetics until individual Windows review.
