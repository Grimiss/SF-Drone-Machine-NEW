# RC180bq development — Polyloop capture Stage 1

Status: DEVELOPMENT ONLY; RC180bp remains authoritative.

Baseline: 697/697. Stage 1 focused: 32/32. Complete suite: 729/729, zero failures.

Only ownership preparation is added: `createPolyloopCaptureOwnership` classifies fixed-loop, established-polyloop and new-polyloop, with 120-second sample-rate-dependent mono/stereo temporary PCM capacity for new Polyloop. All allocations are preflighted before recorder nodes start; allocation failure reports an error and does not publish PCM. Ownership lives on the active recorder and is discarded when the recorder is released. Temporary storage is never passed to `writePcmFrame`, `pcmRecToBuffer`, `trackAudioBuffers`, Save Tape, Track-O-View or Bounce.

Current audible recording behaviour and existing loop-length publication are deliberately unchanged. The 120-second capacity is NOT physical tape length.

Production change: fourtrack-wireframe.js only.
Tests added: tests/unit/rc180bq-polyloop-capture-stage1.test.js (32 tests), with fixture RC180bq_STAGE1_PROTECTED_BASELINE.js.txt.
Tests adapted: tests/unit/rc180bc-latest-pass.test.js and tests/unit/rc180bd-tape-edit.test.js (legacy whole-function equality excludes ONLY new Stage 1 preflight and ownership property).

No changes to writePcmFrame, modulo placement, AudioWorklet protocol, STOP/finalisation, ONE PASS, SOS, playback, Offline Bounce, LOOP LENGTH UI, Hot ARM/SOS/Input, destination publication, or Time Stretch.

Stage 2 NOT STARTED. No Windows UAT required: no audible/user-visible behavioural change intended.
