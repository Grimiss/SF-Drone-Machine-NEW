# GRIMISS FX Lab v1.4 — MD-02 Balanced Particle Delay UAT

## Baseline
- MD-01 source: `Drone_Machine_v1_4_MD01_Multi_Delay_Finalisation_UAT.zip`
- MD-01 source SHA-256: `d518fee7781686333863116ebfb4b1baebe02a5ea99e9752350135c62851a260`
- Baseline MD-01 file is preserved, not modified.

## Changed implementation files
- `fxlab-phase1.js`: adds bounded `particleDelaySeconds` and `particlePan`, drives six existing Web Audio DelayNodes from XY movement without changing the delay topology or feedback coefficient limits. SPREAD now scales true spatial width, not only slow LFO; at 100% ball X has full authority. TIME still sets base echo intervals, now further animated by the ball positions. Delay param smoothing is 65 ms.
- `fourtrack-wireframe.js`: creates genuinely fresh shared-parallel sessions from v1.4 `parallelDefaults` instead of migrating the old factory per-track snapshot. Fresh sessions initialise AUX3 sends to 60% so the default-ON Multi-Delay receives audible signal. Explicit saved shared FX states retain their ON/OFF, TIME, SPREAD, MIX, AUX3 and routing values. Live XY updates now pass ball positions to the six existing delay processors.
- `tests/unit/md02-particle-delay.test.js`: new targeted integration and boundary checks.
- `tests/unit/multidelay-six-independent.test.js`: expected live delay-time automation updated, preserving the assertions about independently allocated six long-capacity delays and track isolation.

## What is unchanged
- Shared parallel FX topology, eight source routing controls, RETURN level, six distinct feedback paths and stable coefficient limits, FX Lab window and appearance, six-ball collisions, FREEZE/UNFREEZE and stored velocities, source PCM, tape recording, transport, Internal Bounce, SPLICE, Global FX and CF-01.
- Explicit saved sessions are not reset to new defaults.

## Behaviour to check on Windows
1. Start a genuinely **new** session and open FX Lab: Multi-Delay ON, SPREAD 100%, MIX 100%, TIME 50%, BALL SPEED 50%, LIVE. New-session AUX3 sends default to 60%; loaded tape sessions preserve their original sends.
2. Play a sustained stereo/mono tape loop. Compare effects ON/OFF; set SPREAD to 100%, then 0% and back. At 100% echoes should move widely. At 0%, they collapse towards centre.
3. Compare BALL SPEED 0%, 50% and 100% with a simple sound (e.g., short piano note/impulse). Fast movement should create clear dynamic movement in PAN, feedback and tap delay times; at low speed it should evolve gently.
4. Compare TIME at 0%, 50%, 100%: widely distinct echo spacing. The very long taps are capped by the existing 8s maximum.
5. FREEZE and manually move several balls: their new positions must affect stereo and echo timing without restarting feedback audio; UNFREEZE resumes from those positions.
6. Test extreme feedback (balls near upper boundary) at high BALL SPEED: no excessive clipping, clicks or runaway echo. Use a lower source level while checking.
7. Save/reload explicit OFF, custom MIX/SPREAD and AUX3 settings: existing saved values must win.
8. Test 8 routing switches, RETURN, four tape tracks and Global FX for regressions.

## Tests / limitations
- Targeted MD-02 tests: 5/5 passed.
- Full node unit suite: 1,064 passed / 30 historical failures / 1,094 total; no new failures.
- `node --check` passed for both changed production files.
- Headless Chromium full app page load could not complete in this environment; full Web Audio listening not verified.
- Delay-time modulation intentionally produces slight pitch/texture variation as moving DelayNodes resample their delay duration. It is bounded and smoothed, but listening approval is required.
- The 60% AUX3 send only applies to newly initialised sessions. On loaded older sessions, raise the existing AUX3 send if no echo is heard.

MD-02 is a separate UAT. Do not treat its tonal balance as approved until Windows listening is complete. Do not proceed to the other five effects automatically.
