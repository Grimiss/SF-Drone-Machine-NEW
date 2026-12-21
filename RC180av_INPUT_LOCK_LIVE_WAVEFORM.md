# RC180av — Input Lock and Live Recorded-PCM Waveform

Parent: RC180au MUTE/SOLO Restoration, splice/UI branch. Candidate; Windows UAT required.

## Changes

- `fourtrack-wireframe.js`: INPUT click handler returns during `recordingControlLocked()`; INPUT uses the established ARM/SOS disabled state and unlocks after recording stops.
- `fourtrack-wireframe.js`: existing recording UI timer now refreshes Track-O-View at most ~8 times per second only after `rec.samplesWritten` increases. The displayed waveform raster is derived from the actual in-progress `rec.pcm[0]` tape buffer, including original retained samples and overdub results, instead of a microphone analyser overlay. No second tape-position model or clock.
- `fourtrack-wireframe.js`: non-destructive Source Gain scales display amplitude and updates raster upon deliberate gain adjustment. Track LEVEL does not affect raster.
- `index.html`: RC180av label.
- Unit tests: updated structural expectations and added four focused assertions.

## Audio safety

The AudioWorklet, PCM writer, capture lifecycle, recording cursor, recording finalization, authoritative PCM and splice/playback DSP were **not changed**. The visualization reads recorder PCM without mutating it. Hot ARM/Hot SOS remain deferred.

## Caveats / Windows UAT

- 431/431 node unit tests pass (427/427 starting RC180au baseline).
- Playwright browser runner unavailable in this environment (`error: unknown command 'test'`); real Windows/Edge rendering/audio UAT is required.
- Verify INPUT lock during active REC and pause, unlock after STOP, and actual input remains latched.
- Overwrite a track containing recognizable source: new waveform should appear progressively where written; unwritten regions remain unchanged. Test SOS overdub likewise.
- Verify empty track capture, STOP→PLAY, loop wrap, Fixed/Polyloop, REV/FRS/half speed, Source Gain display, CLEAR, WAV import, inline Source Edit, SAVE/LOAD, no waveform shimmer.
- Confirm actual Windows recording stays clean. Historical intermittent pops remain unresolved, per latest UAT report.

This build follows the latest user-supplied RC180au clean-repeat-test status for test candidate purposes; the earlier RC180at clean / RC180au noisy A/B result remains documented and must be reconciled by new Windows UAT before v1.0 baseline promotion.
