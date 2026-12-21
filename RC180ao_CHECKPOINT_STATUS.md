# RC180ao — SPLICE validation / stable Track-O-View / per-track CLEAR

**Starting checkpoint:** RC180an WAV Import UAT, itself derived from RC180am SPLICE prototype from untouched RC180ae. This is *not* a consolidation with the RC180ah–RC180al Hot ARM branch. RC180an baseline `npm run test:unit`: **401 passed, 0 failed**. After change: **407 passed, 0 failed**.

## Windows recording observation
Recording clicks/pops — previously observed, currently not reproducible following PC/application restart. Extensive subsequent recording, overdub, punch and character-setting UAT is currently clean. No recording-system change authorised. The restart is not a proven cause. This branch contains the RC180ae-derived batch ARM recorder, not the later Hot ARM implementation.

## SPLICE status
The existing RC180am prototype remains opt-in, disabled by default. No changes to `splice-foundation.js`, `splicePlaybackBufferPort`, CLEAN, ROUGH, LENGTH, MIX, physical/audible length models, or physical tape/player DSP. Existing focused foundation/integration tests pass for deterministic CLEAN, channel preservation, physical duration, blank tape, MIX and CHARACTER. Real sonic evaluation of 40/80 Hz, drone, pad, voice, transients, stereo, REV, Fixed/Polyloop, FRS and half-speed requires **manual Windows audio UAT**. No actual listening was possible in this environment, and no sonic acceptance is claimed.

## Waveform
Existing renderer resampled a single moving waveform value per horizontal pixel based on `tr.position` on each update, causing shimmer. Replaced the Track-O-View playback raster with a deterministic static peak envelope keyed by original PCM identity, source window, loop geometry, read speed, direction and canvas dimensions. No per-frame canvas resets or waveform recomputation with transport position unchanged. The stationary playhead remains at 50%; the existing physical splice marker updates from tape phase and advances left to right during forward playback. REV mirrors full-source EDIT waveform and existing transport semantics are unchanged. A recording preview is still allowed to update while recording. Canvas/editor behavior and visible direction require manual Windows visual UAT.

## CLEAR
A compact CLEAR button follows EDIT in each Track-O-View lane (REV / ½ SPEED / EDIT / CLEAR). Requires confirmation for an occupied track, removes **only its authoritative track source PCM**, resets obsolete source window metadata to empty, invalidates its waveform, and persists empty state through the existing tape snapshot. Track physical duration, Fixed/Polyloop mode, position, REV, half-speed, rotation patterns, EQ, FILTER, pan, level, AUX, ARM, SOS, MUTE/SOLO and other tracks remain unchanged. Clearing during playback invalidates pending reader rebuilds, detaches that track's current reader, and fades/disposes the old reader through the existing fade utility. CLEAR during recording / unsafe scrub state is blocked. A cleared track may be recorded into or imported into again without new state ownership. No new tape clock, playback reader, or persistence format.

## File changes from RC180an
- `fourtrack-wireframe.js`: static Track-O-View peak renderer/cache; per-track CLEAR operation and confirmation handler; existing physical splice motion preserved.
- `index.html`: four CLEAR buttons in existing lane control strip and build label.
- `tests/unit/rc180ao-wave-clear.test.js`: six new focused tests.
- Existing unit tests: only build-label expectations and two obsolete waveform-formula assertions updated to check current invariants.
- New checkpoint report and UAT sheet.

## Not changed
Recording capture, input routing, PCM writer, clock mapping, audio DSP, splice foundation, WAV import, Save/Load schema, games, global rack, session, preferences, geometry of other sections, Track-O-View structural layout. No Hot ARM merge or multiple named tape implementation.

## Limitations and tests
Node unit suite **407 passed, 0 failed** (baseline **401 passed, 0 failed**). Browser visual rendering, live Windows audio audition, Clear while active playback, and actual Save/Reload through Edge's IndexedDB require manual Windows verification. Existing unit-suite checks are not a replacement for real audio/browser UAT. The ZIP excludes only `Assets/Test Audio/Test Audio - MkI.wav`, an unreferenced test recording; `Assets/test-audio.wav` remains because `app.js` and `scripts/build-pages.js` reference it.
