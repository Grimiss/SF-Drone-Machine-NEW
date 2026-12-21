# RC170 — Four-Track PCM Recording Engine Status

## Files changed
- `fourtrack-wireframe.js`
- `style.css`
- `index.html`

## Recording engine
The primary four-track tape recorder now uses an inline AudioWorklet (`sf-4track-recorder`) to capture uncompressed Float32 PCM from each armed track's selected input path. MediaRecorder/Blob/decode is no longer the authoritative four-track tape-recording path.

Each armed track owns one PCM write session but all sessions derive motion from the same RC166/167 physical transport clock. Incoming worklet frames are resampled onto physical tape distance using the current signed transport velocity, so FRS/Speed changes change how much tape passes the record head without creating another recording clock.

The current MONO 1–4 and STEREO 1+2 / 3+4 routing is retained. The armed track fader remains Record Level and sits before PCM capture.

## Write semantics
- New/non-SOS recording preserves tape outside the physical region traversed by the record head and replaces only the written region.
- SOS starts from the existing track buffer and adds new PCM at the corresponding tape positions with conservative overdub gain.
- CONTINUOUS recording wraps the PCM write cursor around the physical loop without rebasing the pass.
- ONE PASS is no longer a wall-clock timeout. Completion is driven by physical distance written from the record-start position to the relevant loop boundary.
- Fixed Loop uses the common loop length; Polyloop uses the armed track's own loop length and position while consuming the same physical transport motion.

## Recording Pause / Resume
Recording PAUSE freezes the authoritative transport and stops PCM writes without finalising the recording session. Resume uses the normal Count-In path, then continues writing from the held physical tape position using the same worklet/session state.

## Monitoring and live waveform
Existing tracks continue to monitor through the normal four-track playback graph. Replacement recording mutes the armed tape track; SOS may monitor the existing armed material. The RC169 live Track-O-View recording waveform remains driven from the incoming Record-Level signal and follows the same physical track position.

## Metering
RC169d/f real track meters and fixed zones are preserved. Armed track meters remain input/record-path meters; unarmed meters remain track-output meters.

Master L/R meters now use two real analyser taps after Master Volume/Mute. The two channels meter independently and use fixed green → amber → red physical zones.

## Preserved behaviour
RC166–RC169g transport, FRS/Speed, live Scrub, Scrub Performance, immediate REV, Track-O-View direction, physical tape direction, Record Level behaviour, persistent Global Effects rack, and SAVE TAPE PCM persistence remain in place.

## Automated checks
- JavaScript syntax: PASS (`node --check fourtrack-wireframe.js`)
- Existing unit suite: 39/39 PASS
- Browser test command remains pre-existing/misconfigured (`playwright test` reports `unknown command 'test'`).

## Manual audio tests required
Real microphone/audio-interface behaviour cannot be honestly verified in this build environment. Please manually check mono/stereo input routing, Record Level gain, ONE PASS at mid-loop, CONTINUOUS wrap, record Pause/Resume, SOS, input monitoring, live recording waveform alignment, L/R master-meter independence, repeated REC/STOP cleanup, and click behaviour at physical write boundaries with the Behringer interface.

## Remaining limitations / review points
- AudioWorklet message delivery is quantum-based, so browser scheduling jitter remains possible, although PCM placement is derived from physical transport velocity rather than MediaRecorder wall-clock duration.
- A multi-track ONE PASS with unequal Polyloop lengths currently finishes the shared recording operation when the first armed track reaches its own pass boundary. If a different product rule is desired (for example, each armed track independently punches out), that should be decided explicitly rather than hidden in the engine.
- Recording while transport direction is deliberately reversed is supported by the signed write cursor, but needs manual product/audio verification.
