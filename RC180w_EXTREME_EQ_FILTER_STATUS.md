# RC180w — Extreme EQ and FILTER tuning

Authoritative baseline: RC180v. This checkpoint changes only the per-track EQ/filter DSP constants, RC display label, and corresponding tests. Original RC180v remains unchanged.

## DSP changes

- Per-track TILT EQ: complementary low/high shelves at 650 Hz / 1450 Hz, replacing 450/2200 Hz; maximum ±15 dB, replacing ±9 dB. Negative controls emphasize bass (+15 low, −15 high); positive emphasize treble (−15 low, +15 high). Centre remains 0 dB on both. Smoothing 35 ms unchanged.
- Bipolar FILTER: low-pass extreme 350 Hz instead of 1200 Hz; extreme Q 8.0 instead of 5.5 on both HP and LP. High-pass extreme remains 750 Hz; normal LP 4500 Hz and normal HP 320 Hz, neutral 20 Hz HP / 20000 Hz LP, mid Q 1.0 and neutral Q 0.7 unchanged. Log cutoff interpolation, .55 transition, .001 dead zone and .025 s smoothing unchanged. No make-up gain.
- Filter topology remains HP -> LP; per-track node instantiation, placement, controls, persistence and audio graph unchanged.
- All five Global Effects, WIDTH SPREAD, transport, recording, Track-O-View, layout, Stage 1 model and Stage 2 boundary unchanged.

## Validation

- `npm run test:unit`: 357 passed, 0 failed.
- `node --check fourtrack-wireframe.js`: passed.
- Added executable targeted DSP-value tests for EQ extremes/neutral and filter extremes/normal/neutral with smoothing.
- Manual UI test: not performed; geometry unchanged.
- Manual audio test: NOT AUTOMATICALLY VERIFIED — required for clipping, resonance, stereo character and centre neutrality.
- Browser/Web Audio listening tests: not performed.
- As before, offline/bounce DSP parity has not been verified.

## Risk

At ±15 dB shelving and resonant Q 8, bright/noisy material can produce pronounced peaks and possible clipping; user should assess at moderate volume and reduce track Level where necessary. No automatic gain compensation added.
