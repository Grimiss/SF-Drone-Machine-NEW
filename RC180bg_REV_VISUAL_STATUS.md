# RC180bg — Normal Tape View REV Visual Correction

Starting authoritative checkpoint: RC180bf (289 entries, ZIP integrity PASS).
Baseline: 490 passed, 0 failed.
Final executable unit tests: 494 passed, 0 failed (4 new focused tests).

## Scope
- Production JavaScript: `fourtrack-wireframe.js`, function `drawWaveToCanvas()` only.
- Normal moving TAPE VIEW uses a reversed-source raster in REV, respecting selected source end and blank physical tape.
- REV visual offset subtracts the existing physical phase, moving right to left; forward offset retains its original expression.
- `index.html`: visible build label and title updated to RC180bg only.
- Existing version-pinned tests updated to RC180bg (6 files); no behavioural assertions weakened.
- Four new focused Node tests added in `tests/unit/rc180bg-rev-visual.test.js`.

## Protected source
- `transportSnapshot()` unchanged.
- `physicalPlaybackBuffer()` and REV audio unchanged.
- Recording writer / AudioWorklet unchanged.
- Source Edit rendering/semantics unchanged.
- FRS, half-speed and Rotation Pattern logic unchanged.

## Browser testing
Project Playwright 1.55.1 browser regression NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE.
Windows playback, REV listening, recording and visual shimmer UAT NOT EXECUTED.

## UAT
1. Forward: stationary yellow head; waveform travels left to right.
2. REV: backwards audio; stationary head; waveform travels right to left.
3. Toggle REV while playing; visual remap may accompany audible remap.
4. Several full revolutions forward and REV; inspect wrap, drift and shimmer.
5. Short selected source on longer tape: verify the blank region stays blank.
6. Test FRS and half-speed forward and REV.
7. Test independent REV states and differing Polyloop lengths across tracks.
8. Listen to several REPLACE and SOS recordings for clicks, pops and timing regression.
