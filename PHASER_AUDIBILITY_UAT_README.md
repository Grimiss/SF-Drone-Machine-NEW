# GRIMISS SOUND FACTORY — PHASER AUDIBILITY UAT

This UAT changes **only the PHASE side** of the existing PHASE / FLANGE AudioWorklet:
- Phase first-order all-pass sweep widened from 200–1600 Hz to 150–2200 Hz.
- Phaser feedback ceiling increased from 0.23 to 0.32 (normalised 0–100%).
- Two first-order all-pass stages, free-running 0.001–5 Hz LFO, unchanged flanger implementation.
- No changes to the GUI, cassette assets, transport, reverb, delay or recording.

## IMPORTANT — Screenshot explanation
The earlier screenshot showed **BLEND 100% (FLANGE)** and **module MIX 0% (DRY)**. These settings make PHASE inaudible regardless of RATE, DEPTH or FEEDBACK.

## Windows listening test
1. Extract this ZIP and launch the included START_DREAM_TEST.bat.
2. Load a harmonically rich pad or sustained chord, press PLAY, enable FX LAB and PHASE / FLANGE.
3. Set **BLEND = 0% (PHASE)**, **module MIX = 100%**, and FX LAB master MIX = 100%.
4. Try RATE 75%, DEPTH 100%, FEEDBACK 0%, then FEEDBACK 50%. Compare effect ON/OFF.
5. Then set BLEND 100% (FLANGE) and confirm the flanger sounds as it did before.
6. Verify reverb, delay, tape, global effects and recording behaviour.

## Regression tests
`npm run test:unit`: 1008 pass / 30 existing fail (no new failures).
New audio-output regression confirms strong phaser cancellation at BLEND 0%.
Windows audio listening and prolonged playback are not verified here.

## Known issue
Earlier intermittent all-track silence remains unresolved.
