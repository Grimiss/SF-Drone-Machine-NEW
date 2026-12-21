# RC180bk — normal TAPE VIEW effective-source fade preview

Authoritative source: accepted RC180bj. Baseline Node unit suite: 511 passed, 0 failed. Final Node unit suite: 516 passed, 0 failed (five focused tests added).

Changed production files: fourtrack-wireframe.js (moving tape waveform raster only), index.html (version labels only). The normal tape raster now uses the source fade envelope and source gain when drawing occupied material. It computes occupied sample count from the same capacity/rounding rules as physicalPlaybackBuffer and maps original source samples to physical buffer sample indices (including REV) before applying Fade In and Fade Out. Raster cache keys include fade durations and curves. Source EDIT preview, audible blue play indicator, scrolling direction/offset, audio, transport, recording and original PCM were not modified.

Existing unit tests: no behavioural assertions weakened; version-label expectations updated for RC180bk. Five new focused unit tests in tests/unit/rc180bk-moving-source-fades.test.js. Playwright browser regression: NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE. Windows manual UAT remains necessary.

Important limitation: this is a visualization-only change. It does not bake edits into source PCM or modify audio. Automated tests do not establish browser/audio perceptual alignment.
