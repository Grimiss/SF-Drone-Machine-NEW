# RC180bq development Stage 3A-2 — Windows/Edge protocol gate

Formal authoritative release: RC180bp (unchanged).
Starting accepted checkpoint: RC180bq-dev-polyloop-capture-stage3a1 (823 tests).

Production changes: fourtrack-wireframe.js (new-only processor INIT/READY and STOP/ACK, independent established cutoff and finalisation, shared completion, failure-only 5s timeout, optional Edge diagnostic); index.html (checkpoint title/build label).

Protected Stage 2B dual-write remains; sequential capture is temporary and not published. No Stage 3B freeze, no Stage 4 capacity completion, no Stage 5 publication.

Automated regression: 849 passed / 0 failed, including production worklet executed in Node VM and shared main-thread coordinator simulated deterministically. Eight obsolete structural assertions adapted narrowly after replacement behaviour tests. Real Edge AudioWorklet message scheduling and port delivery require Windows proof before Stage 3B.

## Edge test (development-only)

1. Open `index.html?polyloopDiagnostic=1` in Microsoft Edge (serve over localhost if local microphone permission requires it).
2. Open Developer Tools (F12), Console. Select POLYLOOP, arm an empty track, press REC, record several seconds, then STOP.
3. In Console enter `SoundFactoryPolyloopDiagnostic.report()`.
4. Expected: a row for the recording token with `result: PASS`, showing `INIT → READY → FIRST_PCM → STOP_REQUEST → STOP_ACK → DRAIN_COMPLETE` in that order. Extra PCM messages are intentionally not printed. No `SoundFactoryPolyloopCaptureFailure` value should appear.
5. For mixed ownership, first create an established Polyloop track; then arm it and an empty track together, record, STOP, rerun report. Expected: the new token reports PASS and `ESTABLISHED CUTOFF COUNT` is at least 1. Console must show `ESTABLISHED_CUTOFF` before that new token's `STOP_ACK`.

A FAIL row, missing event, missing ACK, capture failure, or established cutoff after new ACK is a FAIL. Do not proceed to Stage 3B until confirmed.
