# RC169c — Track-O-View / Tape Direction Corrections

- Live recording preview now originates at the stationary Track-O-View playhead rather than the left edge.
- As recording continues, already captured waveform data travels right-to-left behind the playhead.
- Existing completed-waveform REV behaviour is preserved: engaging REV reverses waveform travel as well as audio.
- The physical open tape-loop reel animation is corrected so normal forward transport represents left-to-right tape travel across the lower head path; REW/reverse uses the opposite direction.
- No transport, scrub-performance, recording-engine, DSP, or geometry changes were made.
