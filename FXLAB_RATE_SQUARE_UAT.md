# FX LAB RATE + SQUARE TREMOLO — WINDOWS UAT

Based on `Drone_Machine_FXLab_Three_Effects_Tails_UAT.zip`.

## Changes
- PHASE/FLANGE, CHORUS and FX LAB TREMOLO RATE: retain 0.001–5.0 Hz, with slider exponent remapping `0.001 * 5000 ** ((RATE/100) ** 0.70)` instead of the former direct log mapping. Audio-clock phase state and existing smoothing preserved.
- FX LAB TREMOLO square shape only: dedicated per-channel low-pass filters smooth oscillator amplitude-modulation edges (6–18 Hz depending on rate). Other shapes use a high cutoff; Global Tremolo untouched.
- No changes to the effects' default slider positions, Global FX, cassette, recording, transport, tails, art or layout.

## Windows listening tests
1. At similar DEPTH/MIX, sweep RATE across 0, 25, 50, 75, 100% on PHASE/FLANGE, CHORUS, TREMOLO. Ensure gradual perceived change and extremely slow minimum.
2. TREMOLO SHAPE=square, DEPTH=85–100%, RATE=65–100%, and switch other shapes: confirm reduced clicks without excessive pumping or new audio dropout.
3. Test repeat/stop/pause tails, all four FX Labs together, save/load, reverse and speed variation.

## Automated results
Node unit suite: 1,017 passed / 30 pre-existing failures, 0 new failures (1,047 tests). Focused test set: 11/11 passed.
Windows realtime/audio-hardware listening NOT verified here. Earlier intermittent all-track silence remains unresolved.

## Files changed
- `fxlab-phase1.js`
- `fxlab-ce2-chorus-worklet.js`
- `fxlab-vintage-phase-flange-worklet.js`
- `tests/unit/fxlab-three-upgrades.test.js` (updates an old source-regex assertion to the approved mapping)
- `tests/unit/fxlab-rate-square-tuning.test.js` (new)
- This README

Retain previous UAT and STAB-01 rollback ZIPs.
