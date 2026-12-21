# RC180bq development — Polyloop capture Stage 2B

Development-only checkpoint; RC180bp remains authoritative.

Baseline: accepted Stage 2A archive, 781/781 unit tests. Final: 801/801 unit tests (20 new integration tests), 0 failures.

Production integration: `fourtrack-wireframe.js` receives a narrow new-Polyloop-only dual-write branch at the physical PCM generation/destination boundary. One generation/resampling path supplies the compatibility ring (`rec.pcm`) and temporary non-authoritative sequential capture (`rec.captureOwnership.sequential`). Only the latter has 120-second capacity, independently of the compatibility ring. New-Polyloop ONE PASS no longer stops at inherited compatibility ring duration. Fixed Loop and established Polyloop retain the previous ring writer and ONE PASS logic. No STOP/publication changes.

Browser adapter: `polyloop-sequential-capture.js` exposes the SAME helper via CommonJS in Node and `window.SoundFactorySequentialCapture` in browser. `index.html` loads helper before `fourtrack-wireframe.js`. No bundler.

Worklet ordering audit: `processor.port.onmessage` synchronously calls `writePcmFrame` without await; each callback generates and appends frames synchronously. Messages from the same MessagePort are delivered in order by the platform. Stage 2B does not establish a STOP cutoff or guarantee delivery of pending blocks; Stage 3 remains necessary.

20 new integration tests cover ownership, same generated values, mono/stereo, circular wrap, capacity clipping, speed/frame counts, pause gate, new-tape ONE PASS guard, SOS source creation, non-publication, browser loading, and protected unchanged STOP/worklet.

Four legacy structural tests initially failed because they required the writer to remain byte-identical or prohibited ownership references. Those assertions were narrowly adapted to remove only the exact Stage 2B destination branch before comparing historical source; `rc180bq-stage2b-test-utils.js` fails loudly if the audited branch changes. No behavioral regressions identified. The Stage 2A direct helper tests remain unchanged.

Temporary sequential capture is not a usable tape. STOP still publishes only compatibility circular PCM. No variable-length publication, final physical-loop assignment, STOP barrier, AudioWorklet protocol change, duplicate generation/resampling algorithm, Hot ARM/SOS/Input, Bounce destination publication or Time Stretch. Stage 3 not started. Windows UAT not required for this non-authoritative proof.
