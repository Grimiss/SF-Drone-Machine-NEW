# Minimal future DSP insertion contract (documentation only)

No DSP engine or GUI changes are included in this checkpoint.

- **Ownership:** four persistent per-track FX Lab instances; never attach a stateful processor to disposable playback readers.
- **Input:** already-recorded track playback after track EQ/HP-LP, before rotation/LEVEL/PAN/AUX. No live input and no recorder connection.
- **Processor lifecycle:** create once per track/effect, update smoothed parameters, suspend safely if bypassed, release on engine teardown.
- **Audio boundary:** Web Audio AudioNode input/output today; future WASM would be hosted in an AudioWorkletProcessor with a stable stereo/buffer/parameter interface.
- **Realtime rules:** no arbitrary main-thread JS, DOM, file I/O, network, locks or unbounded allocation in process(); configure buffers outside callbacks.
- **State:** versioned, JSON-compatible effect parameters; reuse existing SAVE TAPE normalization and unknown/missing effect defaults.
- **Timing:** processor/audio clock owns sample-rate modulation; GUI merely visualizes state via bounded telemetry.
- **Latency/tails:** report explicit latency and tail behavior; do not insert native plugin-hosting or latency compensation in this pass.
- **CloudSeed Core:** evaluate its license separately and wrap compiled DSP only AFTER a dedicated benchmark, tail test and bypass test. Do not integrate it here.
- **Routing caveat:** current shared FX Lab output is disconnected/reconnected during overlapping reader creation; this must be addressed before extending the audio graph.
