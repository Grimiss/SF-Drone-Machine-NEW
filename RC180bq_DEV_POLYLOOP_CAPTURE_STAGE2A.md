# RC180bq development — Stage 2A isolated placement proof

**Not a formal RC checkpoint. RC180bp remains authoritative.**

Starting point: accepted RC180bq-dev-polyloop-capture-stage1 archive.
Baseline reproduced: 729/729 tests, 0 failed.

Stage 2A adds `polyloop-sequential-capture.js`, an isolated CommonJS helper accepting **already-generated physical PCM**. Its `createBoundedSequentialCapture({channels,frameCapacity,pcm?})` returns `appendPhysicalFrames(channelArrays)` with `{requested,accepted,rejected,acceptedFrameCount,capacityComplete}`, `pcm`, and `dispose()`. The helper supports 1 or 2 aligned channels and writes only to contiguous positions from zero. Invalid blocks reject before mutation. Overflow is clipped, not wrapped. `dispose()` prevents further appends and releases owned array references. For external arrays, the caller retains its own references; disposal does not zero those arrays.

The helper is **not imported or called by production code**. No sample generation, resampling, clock, worklet, transport, publication, or playback is present in the helper. It is intentionally separate from the Stage 1 temporary storage, pending Stage 2B integration.

No production source modified. `fourtrack-wireframe.js`, `index.html`, `style.css`, and existing tests remain byte-identical to Stage 1. Fixed Loop, established Polyloop, ONE PASS, SOS, STOP, AudioWorklet, accepted UI, and offline bounce are unchanged.

No variable-length tape or physical length published; no STOP barrier; no destination publication; no Time Stretch or Hot ARM/SOS/Input.

No Windows UAT required: no live production recording behaviour changed.

Stage 2B and Stage 3 **not started**.
