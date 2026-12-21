# RC180at — v1.0 Recording Control Lock

Starting checkpoint: Sound_Factory_RC180as_Track_O_View_Finishing.zip (untouched rollback).
Scope: UI only. Hot ARM and Hot SOS remain deferred until post-v1.0.

## Modified source files and exact regions
- `fourtrack-wireframe.js`: `setTransport()` (~1421–1431), call `syncRecordingControlLocks()` on transport transitions; ARM/SOS handlers (~1641), both early-return while locked; `recordingControlLocked()`, `syncRecordingControlLocks()`, and `syncTrack()` (~1643–1645), disable/mark ARM and SOS without changing latched state or other controls.
- `style.css`: last two lines, existing button visual language extended to locked ARM/SOS (`opacity:.52`, `cursor:not-allowed`). No geometry changes.
- `index.html`: checkpoint display label updated RC180as → RC180at only.
- `tests/unit/rc180at-control-lock.test.js`: four focused tests of STOP/REC/paused recording lock, guards, disabled state, and unchanged recorder snapshot/write semantics.
- Five existing `tests/unit/` files: updated checkpoint-label assertions RC180as → RC180at only.

## Preserved
Recorder Worklet, PCM writer and destination mapping, `rec.overdub`, recording clock and finalisation, Fixed Loop, Polyloop, audio monitoring, source PCM, playback, SPLICE, Source Gain, Track-O-View, and saved-state ownership remain unchanged.

## Automated verification
RC180as baseline 419 passed, 0 failed.
RC180at final `npm run test:unit`: 423 passed, 0 failed.
`node --check fourtrack-wireframe.js`: passed.
Full graphical/audio Windows Edge UAT not executed here; required before acceptance.

## Windows UAT
1. Before REC, ARM TRK1 and choose SOS OFF. Confirm controls respond normally.
2. Start REC. Attempt to change ARM or SOS: neither should change, both appear subdued, and recording continues uninterrupted.
3. PAUSE an active recording: both controls stay locked. Resume and STOP: both unlock.
4. Start another recording with SOS ON, check additive overdub behaviour matches RC180as.
5. Confirm MUTE/SOLO, one waveform, stable visuals and other RC180as features behave as before.

Historical recording pops: previously observed on a divergent recording branch, presently not reproduced on RC180as; no attribution to a PC restart and no attempted fix.
