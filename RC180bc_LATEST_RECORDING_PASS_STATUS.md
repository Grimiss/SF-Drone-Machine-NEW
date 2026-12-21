# RC180bc — Latest Recording Pass Metadata Foundation

Starting checkpoint: RC180bb Fade Curve Gestures. RC180bb archive remains unchanged. This is a metadata-only derived checkpoint, not a consolidated v1.0 baseline.

## Changed
- `fourtrack-wireframe.js`: per-track `latestRecordingPass` initialisation; snapshot from recorder on successful PCM commit; CLEAR/WAV import resets; Save Tape/Load Tape round-trip and legacy null migration; development-only console readout `SoundFactoryLatestRecordingPass(trackNumber)`.
- `tests/unit/rc180bc-latest-pass.test.js`: seven focused tests covering REPLACE, SOS, 0.5–2.5 revolutions, nonzero start, reverse cursor, last-pass replacement, failed/empty pass, Save Tape/legacy, and byte-identical audio-critical source functions.

## Sample-space metadata
`{mode:'REPLACE'|'SOS',startSample,endSample,loopSamples,sampleRate,closedRotation}`. All positions are integer physical PCM destination samples, in `[0,loopSamples)`, modulo the track's loop. `startSample` derives from existing `rec.startPosition` using the AudioContext sample rate; `endSample` derives directly from existing `rec.writeSample`. `closedRotation` is true when these indices coincide after nonzero writes; it does not distinguish one vs multiple revolutions. No wall-clock estimate or Source Edit coordinates are used. FRS/half-speed affect only how far the writer actually progressed, not this calculation. Negative write cursors wrap correctly. No direction history is retained.

## Ownership and lifecycle
Only the most recent successfully committed pass is stored. REPLACE and SOS share endpoint metadata but have different audio semantics. Recording with zero new writes preserves previous metadata. Import and CLEAR null the value. Save Tape stores it with track audio; Load Tape restores only when geometry/sample rate match, and treats legacy data as null. Browser localStorage/session state does not restore PCM, so stale metadata is cleared on startup. Existing Session does not provide independent authoritative track PCM restoration.

## Known limitations
Existing recorder can process posted AudioWorklet messages asynchronously; this patch does not change existing finalisation or attempt to drain outstanding messages. Metadata describes the final cursor of samples actually processed at the existing commit point, not any delayed capture blocks. Reverse-direction recording uses signed `rec.writeSample`; only endpoints, not direction history, are persisted. The future smoothing/commit workflow cannot simply discard prior derived edits: prior smoothing currently lives in non-destructive playback state, not original PCM. No solution implemented here.

## Verification
- Original RC180bb automated unit suite: 455 passed, 0 failed.
- RC180bc automated unit suite: 462 passed, 0 failed.
- Browser suite: NOT RUN (Playwright command unavailable in this environment: `error: unknown command 'test'`).
- Windows audible/audio-interface UAT: REQUIRED. No claim of measured Windows timing or PCM listening equivalence.
- Recording PCM writer, capture, physical playback buffer, transport snapshot and SOS addition code compared byte-identical against RC180bb by automated test.

## Windows / Edge UAT
1. Run build; open Edge DevTools Console (F12). After each STOP enter `SoundFactoryLatestRecordingPass(1)` for Track 1 (use 2–4 for others).
2. Fixed 10s loop: REPLACE ~15s from position zero; expect `mode:'REPLACE'`, start near 0, end near 5 seconds times reported `sampleRate` (not necessarily exact due ramps).
3. SOS ~15s; expect `mode:'SOS'`, physical START/END based on actual write cursor.
4. REPLACE then SOS; expect only SOS latest-pass metadata. Test a full physical revolution; start and end coincide (`closedRotation:true`) when sample-exact.
5. Save Tape → Load Tape and verify metadata persists. Import WAV/CLEAR and verify null. Check playback, MUTE/SOLO, Rotation Pattern and Source Edit unchanged. Most importantly, compare recording sound with RC180bb.

No Record Join marker, crossfade, stretch, UI redesign, or recording DSP change was made. STOP for Windows UAT.
