# GRIMISS Sound Factory — MULTI-DELAY Wet Level Hotfix UAT

Starting point: Drone_Machine_6Independent_Delays_Floating_FXLab_UAT.zip (preserved separately).

## Change
- `fxlab-phase1.js`: add a dedicated 2.8x gain stage on the six-delay **wet output only**. The six individual delay voice levels, timing, stereo movement, feedback tap sum, feedback amount, master MIX and all other FX Lab effects remain unchanged.
- `tests/unit/multidelay-wet-output.test.js`: adds tests for isolated wet gain and unboosted shared feedback, including independent four-track instances.

## Test results in build environment
- Focused tests: 6 passed, 0 failed.
- Full Node unit suite: 1003 passed, 30 pre-existing failures, 0 additional failures.
- Browser audio/listening, Windows device stability and earlier intermittent all-track silence: not verified in this environment.

## Windows UAT
1. Unzip the entire application folder and run the included start script (use the same local HTTP start procedure as the previous UAT).
2. Play a tape with a strong transient, enable one track's FX Lab and MULTI-DELAY.
3. With DELAY MIX at 100%, hear the delayed signal at a substantially stronger level, after the selected delay times. Expect no immediate dry signal at full wet.
4. Compare at 0%, 50%, and 100% DELAY MIX. Check volume peaks with dense overlapping echoes and higher FEEDBACK.
5. Switch DELAY off, and listen for other FX and track audio; check all four tracks and the reported intermittent all-track silence.
6. If any clipping or instability appears, use the previous six-delay ZIP as the rollback.

Audio note: The 2.8x amplification is approximately +8.94 dB on the audible wet return only. Peaks from coincident echoes can exceed 0 dBFS in floating-point Web Audio, so use careful monitor levels when testing. This hotfix does not add a compressor, limiter or change the feedback sound.
