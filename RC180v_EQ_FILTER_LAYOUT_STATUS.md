# RC180v — per-track EQ / filter intensity + control overlap correction

Baseline: RC180u (unchanged original package). Source code changes: `fourtrack-wireframe.js` constants only; CSS fixed geometry; build label; updated expectations plus new focused tests.

- Tilt EQ complementary low/high shelves: 450 Hz / 2200 Hz; maximum from ±6 dB per shelf to **±9 dB** per shelf. Centre 0 retains 0 dB gain on both shelves; 35 ms smoothing unchanged. Increased range may change perceived loudness at extremes.
- Filter: identical permanent highpass -> lowpass nodes and log cutoff curves. Resonance peak Q **4.0 -> 5.5** both directions; HP extreme **750 Hz unchanged** to protect drone/bass audibility; LP extreme 1200 Hz unchanged to preserve the favoured LP timbre; Q at centre 0.7 and intermediate 1.0 unchanged, smoothing 25 ms unchanged. No auto makeup gain.
- Layout: changed only fixed per-track CSS. INPUT/PAN upper row (~25px); four knobs lower (~64px), status bottom (~111px), Level and meter moved slightly lower/shortened to avoid PAN. No HTML controls added/removed.

Known limits: fixed 121px lanes still necessarily dense; user needs to test UI hit areas. Subjective sound including resonance gain/possible peaks, actual device audio, and clicks are **not automatically verified**. No Stage 2 changes, no offline render parity work.
