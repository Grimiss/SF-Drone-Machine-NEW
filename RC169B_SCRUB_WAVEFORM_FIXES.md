# RC169b — Scrub / Track-O-View corrective pass

## Changes
- SCRUB REC now records multiple separate scrub gestures into one take. Releasing SCRUB appends a segment instead of replacing earlier segments.
- Turning SCRUB REC on starts a new take; turning it off leaves the full multi-segment take available for playback.
- Recorded Scrub Performance playback is suppressed while SCRUB REC is armed, preventing newly recorded gestures from replaying underneath live input.
- Live scrub response is less heavily smoothed and pointer release freezes the authoritative tape clock immediately before reader fade/cleanup, so scrub motion does not continue processing after release.
- Direction-reader startup is parallelised across the four tracks and cancelled cleanly if the gesture has already ended.
- Track-O-View waveform travel now reverses direction for tracks with REV enabled while retaining the current audio reverse behaviour.
- During recording, analyser-derived waveform peaks are written into the Track-O-View loop in real time. The final decoded MediaRecorder buffer replaces the preview when recording stops.

## Scope preserved
- No UI geometry changes.
- No recording-engine replacement; MediaRecorder remains the capture engine.
- No changes to Tape Type/Character/Condition, Global Effects, FRS, Speed Mod, session or preferences architecture.

## Validation
- `node --check fourtrack-wireframe.js`: PASS
- Unit suite: 39/39 PASS
- Browser/audio listening still requires normal desktop/audio-interface UAT.
