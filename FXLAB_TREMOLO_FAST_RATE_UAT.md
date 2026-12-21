# GRIMISS Sound Factory — Tremolo Fast Rate UAT

Source: RATE Response v3 Windows UAT.

## Change
FX Lab TREMOLO RATE only: the approved RATE v3 mapping is preserved exactly from 0–60%. Beyond 60% an added smooth quadratic extension increases the maximum to 20 Hz. Chorus and Phase/Flange remain 0.001–5 Hz. Global Tremolo is unchanged. The square-tremolo control-signal low-pass smoothing is unchanged.

| Tremolo slider | Frequency (Hz) |
| --- | ---: |
| 0% | 0.001 |
| 25% | 1.25 |
| 50% | 2.50 |
| 60% | 3.00 |
| 75% | 5.859375 |
| 90% | 12.9375 |
| 100% | 20.00 |

## Verify on Windows
Use the usual local launcher. Enable one recorded track's FX Lab and TREMOLO, set DEPTH high and MIX to 100%. Compare RATE 50/60/75/90/100 with sine and then square shapes. At 90–100%, the amplitude modulation becomes extremely rapid and may resemble roughness or ring modulation; lower monitor gain initially. Check square shape for clicking and compare Chorus / Phase-Flange to the previous build. Check that old tapes and effects load.

## Automated testing
Node unit suite: 1019 passed, 30 pre-existing failed (1049 total). Focused rate/tremolo tests: 4/4 passed. Windows listening and extended hardware testing pending.

## File changes
- `fxlab-phase1.js`: isolated Tremolo frequency-mapping helper; no audio-graph or DSP algorithm changes.
- `tests/unit/fxlab-tremolo-fast-rate.test.js`: verifies endpoints, original mapping through 60%, monotonic response, other effects unchanged and square smoothing preserved.
- This README.

The original v3 UAT ZIP and STAB-01 ZIP are rollback builds; neither was modified.
