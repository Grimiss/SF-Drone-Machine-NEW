# RC180aw — Track-O-View Visual Alignment (Windows UAT Required)

Parent: RC180av (the separate, unaccepted test candidate). This does **not** supersede the protected RC180at v1.0 baseline without Windows approval.

## Changes
- `fourtrack-wireframe.js`, `drawWaveToCanvas`: reverse the screen-order mapping of the immutable physical-tape waveform raster while retaining left-to-right visual scrolling. This makes the tape sample at the yellow stationary head correspond to the current physical tape coordinate.
- In the same function, active recording visual phase now uses `rec.writePosSeconds` (already calculated by the existing PCM writer) instead of the separate per-track transport snapshot; non-recording tracks retain the existing transport position. No new clock.
- `index.html`: checkpoint label RC180aw.
- Unit tests: added `tests/unit/rc180aw-wave-alignment.test.js`; updated six obsolete checkpoint-label assertions.

## Verification
- Unit suite: 433 passed, 0 failed.
- JavaScript syntax check: passed.
- No recording PCM writer, AudioWorklet, transport motion, playback DSP or splice changes.
- Browser/audio interface Windows UAT: NOT PERFORMED.

## Windows UAT
1. Fixed Loop, play an imported known-clean WAV and check the waveform at the yellow head corresponds to the sound and moves left to right without shimmer.
2. Begin REC with an empty track at an arbitrary tape position: newly committed waveform should first appear at the yellow head, not an unrelated position.
3. Record Track 1, then Track 2, then Track 3, checking whether each remains aligned during and after the others record.
4. Repeat in Polyloop with distinct track lengths and check REV and loop-wrap.
5. Save/Load and verify unchanged audio and waveform alignment. Listen for bassy pops; the recording engine was intentionally untouched.

## Known limitation
The current recorder's arrival-time PCM placement and tape-clock snapshot are not sample-synchronised. The visual correction follows existing write positions; exact audible phase alignment at capture boundaries must still be verified in Windows and cannot be guaranteed by a renderer-only change.
