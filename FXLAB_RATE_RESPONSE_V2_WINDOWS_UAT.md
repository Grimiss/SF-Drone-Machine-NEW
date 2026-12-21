# GRIMISS FX Lab — RATE Response v2 Windows UAT

## Targeted change
Changed only FX Lab PHASE / FLANGE, CE-2 CHORUS and TREMOLO RATE slider frequency mapping from the previous heavily low-rate-weighted response to:

`rateHz = 0.001 + 4.999 * Math.pow(normalizedRate, 2.7)`

The endpoints remain 0.001 Hz (1000 seconds) and 5.0 Hz (0.2 seconds). The revised curve places more immediately useful modulation speed in the middle of the slider. At 25% the target is about 8.4 seconds/cycle, 50% about 1.3 seconds/cycle, and 75% about 0.43 seconds/cycle. Extremely slow rates remain selectable at the start (5% about 6.6 minutes, 10% about 91 seconds).

No changes to the square tremolo smoothing, chorus/flange/phaser DSP topology, LFO state handling, graphical controls, cassette/transport, Global FX or recording system. Old saved 0–100% slider numbers are preserved but their resulting speeds will change due to the new mapping.

## Changed source files
- `fxlab-phase1.js` — FX Lab TREMOLO RATE response only.
- `fxlab-ce2-chorus-worklet.js` — chorus initialization and RATE response.
- `fxlab-vintage-phase-flange-worklet.js` — phaser/flanger initialization and RATE response.
- `tests/unit/fxlab-rate-square-tuning.test.js` — numerical frequency progression and unchanged square-edge smoothing assertions.
- `tests/unit/fxlab-three-upgrades.test.js` — remove obsolete hard-coded RATE implementation assertion, now requiring the updated expression. Global Tape and Global Tremolo assertions retained.

## Automated verification
- Focused tests: 11 passed, 0 failed.
- Complete Node unit suite: 1017 passed, 30 failed (same previously documented historical failure count), no new failures.
- Windows listening/browser tests: not completed here.

## Windows listening checklist
1. Extract full ZIP and use the existing `START_DREAM_TEST.bat` launcher.
2. On a sustained, harmonically rich recording, audition PHASE / FLANGE at BLEND=0 and MIX=100, then BLEND=100 and MIX=100.
3. Sweep RATE in increments of 10% and confirm that 25–75% gives a broad usable range; allow time for ultra-slow rates at 0–10%.
4. Repeat with CHORUS at DEPTH=70, VOICES=2/3 and MIX=100.
5. Repeat with TREMOLO at DEPTH=70, SHAPE=sine then square, MIX=100. Check square-wave clicking remains resolved near the fast end.
6. Confirm independent effects per track, preserved tails, and no all-track audio silence.

## Rollback
Keep `Drone_Machine_FXLab_Rate_Square_Smoothing_UAT.zip` untouched. This is a separate UAT revision, not a replacement until its Windows listening check is accepted.
