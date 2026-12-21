# RC187 — MIDI-01 foundation (experimental UAT)
Reference RC186. Original archive unchanged. This is a partial implementation checkpoint, not completion of the shared MIDI architecture.

## Changes
- Existing sample-frame MIDI player retained; hosted playback no longer follows the internal step sequencer transport. Hosted MIDI mode changes stop both sequencing sources and release their owned notes. LIVE suppresses generated step and piano-roll notes; hosted legacy BOTH is converted to MIDI. Standalone BOTH is retained.
- Existing piano-roll source chooser now offers LIVE, SEQ, MIDI in hosted mode, and direct playback transport. In hosted LIVE/MIDI, keyboard input bypasses the internal sequencer's root capture. The existing synth tempo is the MASTER BPM; FREE uses its existing independent BPM. Clock mode switching while playing is blocked based on UI telemetry.
- New Track 5 MIDI button opens the original instrument-local piano roll, via the instrument window. This is an interim test interface, not the final separate floating four-tab editor.
- shared-midi folder includes a generated reusable core, generated from the same existing instrument source, and four independent document states. The host Track 5 store mirrors edits from the instrument; the instrument remains authoritative until the editor/state migration stage. Other track documents are empty and not connected to sound engines.
- No FX, tape audio routing or additional instrument changes. Project saving still uses existing mikroSEQ patch state for Track 5; no new four-document project schema yet.

## Results
Four new unit tests pass: document isolation, audio-frame event generation and release on LIVE, distinct MASTER/FREE rates on a common sample rate, actual instrument DSP mode arbitration with standalone BOTH retained. Full unit suite: 1125 pass / 1164 total, 39 failures. The unit test does not constitute a real browser AudioWorklet test. No hardware/Windows UAT performed.

## Remaining work
Actual shared host-level editor and independent authoritative documents, master phase anchoring across instruments, main transport linkage and independent transport preferences, 16-bar limit, central external MIDI routing, timestamped recording, project migration, step-sequencer clock integration, track-level mode selector, and full audio/visual testing. Existing editor retains previous loop length limits and controller path. The current master BPM source remains the existing mikroSEQ tempo control. Do not treat this build as sign-off of the complete MIDI-01 specification.

## Windows UAT
1. Extract to a new folder. Launch as with RC186. Keep RC186 for rollback.
2. Select mikroSEQ on Track 5; confirm audio and INST editor work.
3. Click Track 5 MIDI. In the interim piano roll choose MIDI, add notes and PLAY. Check that the internal step sequencer does not sound simultaneously.
4. Stop, choose SEQ, open the instrument step sequencer and start it. Check the original pattern plays. Switch to LIVE and check automatic notes stop; test manual keyboard.
5. Test MASTER and FREE in the interim MIDI editor, changing mode while stopped; adjust the relevant tempo and verify playback.
6. Close the piano roll and instrument window during MIDI playback. Check audio continues. Stop via the piano roll (main tape transport linkage is not yet implemented).
7. Check tape recording from Track 5, hardware audio sources, mixer/FX, project save/load as regression checks.
8. Report any layout issue (new MIDI button), stuck notes, playback timing issue or audio dropout before further changes.
