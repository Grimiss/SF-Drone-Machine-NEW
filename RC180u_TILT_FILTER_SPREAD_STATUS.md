# Sound Factory RC180u — checkpoint implementation and limits

**Authoritative source:** RC180t, supplied at `/mnt/data/Sound_Factory_RC180t.zip`; original ZIP unchanged. The working source tree was used as the implementation basis.

## Implemented
- Four independent, stereo-preserving track EQs: two serial complementary BiquadFilter shelves each (`lowshelf` 450 Hz and `highshelf` 2200 Hz), up to ±6 dB complementary shelving from a bipolar −100..+100 control. At zero both gains are 0 dB; 35 ms parameter smoothing. Ordering: track source -> EQ low shelf -> EQ high shelf -> recovered filter HP -> recovered filter LP -> microphone/speaker character -> existing track gain/pan/AUX graph. Track EQ nodes are per-playback-reader and are updated in place without rebuilding for knob movement.
- Legacy per-track HP max cutoff reduced **1100 -> 750 Hz**, high/low extremes Q **2.5 -> 4.0**, centre Q 0.7, original two-region logarithmic interpolation and 25ms smoothing retained; LP cutoff values unchanged. No gain compensation added.
- Width auxiliary knob renamed from RATE to SPREAD. Negative end (`-100`) uses 0.1x delay-time/modulation/pan spread and 0.2x wet gain; centre has 1x factors and reproduces RC180t's 20ms/34ms delays, wet/dry/pan/modulation depths and original FRS modulation rate; positive end (`+100`) has 3x delay-time/modulation/pan factor, delay values of 60ms / capped 95ms (existing delay-node maximum 100ms), wet gain unchanged. Both delay times and gain parameters smooth over ~60ms. Width fader and remaining four effect auxiliaries unchanged.
- Legacy `effects.knobs[4]` (previous WIDTH RATE) intentionally ignored unless new `effects.widthSpread` exists; old rate defaults to SPREAD=0. Persisted new parameter is `effects.widthSpread` plus matching UI `effects.knobs[4]`.
- Per-track EQ persisted in track state, saved tape snapshot and user preferences with backward-compatible default 0. Original filter remains separately persisted.
- Main track UI remains four equal-size fixed lanes; each has EQ, FILTER, AUX 1, AUX 2 in that order, PAN/INPUT above, original vertical LEVEL, live meter, ARM/SOS/SOLO/MUTE bank and status below. The original shared Track-O-View remains unchanged. No new independent module scaling.

## Checks
- Unit suite: 351/351 passed (345 original + 6 focused RC180u tests). JS syntax check passed.
- Headless Chromium screenshot attempt timed out: **manual UI testing required** for font/glyph compatibility, hit targets, overlap and hardware proportions. The existing fixed ~123px track row height was retained to avoid sacrificing the lower processing bank; it was not possible to deliver taller rack units without broader geometry changes.
- **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:** listen especially to EQ neutral, boosted/cut shelves and gain, HP/LP resonance and clipping, Width extremes and mono compatibility, and unaffected other effects/tails.
- **Offline parity not verified.** The current `#bounce` handler appears to set a track name and a status message rather than render processed PCM. No claims of bounce/EQ/filter/Spread offline parity are made, and no unrelated bounce architecture was altered.
- No Stage 2 editing/stretch work.

## Files changed
`fourtrack-wireframe.js`, `style.css`, `index.html`, `user-preferences.js`, legacy expectations in `tests/unit/rc180t-effects-filter.test.js`, build-name assertion in `tests/unit/rc179a-repair.test.js`, new `tests/unit/rc180u-tilt-spread.test.js`, this report.
