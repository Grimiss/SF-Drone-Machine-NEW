# RC170a — SOS Continuous Monitor Fix

- SOS + CONTINUOUS recording now publishes each completed physical loop pass to the playback monitor immediately at wrap.
- Newly overdubbed material is therefore audible when that tape section circulates back under the playback head, without waiting for REC to stop.
- The in-progress PCM recorder remains authoritative; the monitor uses a snapshot only for playback.
- Existing audio, physical tape clock, Track-O-View, meters, and persistent shared rack remain unchanged.
