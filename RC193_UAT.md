# RC193 — mikroSEQ DRIVE gain correction
Based on unchanged RC192. Hybrid DRIVE previously divided the saturated signal by its increasing drive factor, attenuating the mix. Replaced with a parallel saturation component (0.65 times DRIVE depth times tanh of the driven signal) added to the clean mix. Zero DRIVE, analogue-only processing, RC192 fixed mixer gain, downstream peak guards and layout remain unchanged. No global gain increase or changes to tape, MIDI, routing or effects.

Offline full-instrument test: three oscillators at 60%, noise 30%, master 65%, single note, effects off; RMS measured after initial 6000 samples at 48 kHz.

| DRIVE | RC192 RMS | RC193 RMS |
|---|---:|---:|
| 0 | 0.148952 | 0.148952 |
| 25 | 0.132362 | 0.179152 |
| 50 | 0.103383 | 0.214657 |
| 75 | 0.070334 | 0.249813 |
| 100 | 0.036401 | 0.282683 |

Four additional drive sweeps (single note, chord, digital only, full-level eight-note chord) all show increasing RMS and finite bounded stereo output. Analogue-only single-note sweep matches prior output to displayed precision. Existing targeted tests: 9/9 passed. Full unit suite: 1139 passed, 39 failed, 1178 total, same failure count as RC192. Standalone HTML regenerated and script syntax checked by build. No real-time Windows audio test performed. Saturation character and perceived loudness need listening UAT; downstream peak protection, filters and effects can affect loudness.

Windows UAT: compare DRIVE 0/25/50/75/100 on Warm Ambient with OSC3 enabled, first with effects off, then with full patch. Try digital alone and all sources together, single notes and chords. Listen for smooth gain change and intentional saturation without unwanted level loss. Repeat with OSC3 disabled. RC192 remains rollback.
