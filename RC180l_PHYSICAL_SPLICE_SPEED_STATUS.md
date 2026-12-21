# RC180l — Physical Splice / Speed Independence

Baseline: RC180k. Focused playback and Track-O-View correction only.

Root cause: RC180k created a Web Audio looping buffer lasting one physical loop in *source-time seconds*, then applied FRS / per-track half-speed via playbackRate, stretching that buffer's audible revolution, while the tape-clock display used another coordinate. Track phases also multiplied clock distance by half-speed. This allowed splice, rotation and source playback to disagree.

Fix:
- The physical-loop playback buffer now has `round(physicalLoopSeconds * effectiveTrackSpeed * sampleRate)` frames (source-clock domain). PlaybackRate is the same effectiveTrackSpeed, so its elapsed duration is the unchanged physical-loop duration once at stable speed.
- Preserve original PCM; read only up to `physicalLoopSeconds * effectiveTrackSpeed` source seconds and leave the rest of the loop buffer silent. Existing sourceStart/sourceEnd select a later part of the source without destroying anything.
- Playback source start offset maps physical phase into the source-clock buffer using the effective track speed. Reverse continues to reverse selected source samples, leaving blank tape after the selected interval.
- During PLAY, physical tape phase and rotation progression do not use the FRS or half-speed factor. Existing recording, wind, and scrub clock paths remain unchanged.
- Track-O-View waveform sampling uses the same source-rate conversion with physical tape phase, and continues to draw blank tape as silence.
- The existing reader replacement and short crossfade are reused; no graph or source PCM migration.

Verification: 301/301 automated tests passed (289 baseline suite with outdated speed-time assumptions updated; 12 new RC180l tests). JavaScript syntax check passed.

MANUAL AUDIO/UI TESTS REQUIRED: speed changes during active playback, physical splice position at different speeds, FOCUS/RELAX/SLEEP and half-speed combinations, rapid toggles, reverse playback, playback ramp transitions, short sources with blank tape, Polyloop independence, effect tails and recording/SOS safeguards. Simulated/static tests do not establish glitch-free audio.

Known limitation: While playbackRate ramps during PLAY/STOP speed transitions, exact source/frame phase can differ fractionally from constant-rate physical clock. This checkpoint preserves current short transport ramps, rather than modifying the recording/transport architecture. Verify transitions audibly on Windows.

No Stage 2 work; original RC180k ZIP unchanged.
