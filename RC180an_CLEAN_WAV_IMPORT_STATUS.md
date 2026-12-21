# Sound Factory RC180an — Clean WAV Import for Splice Listening UAT

**Status: IMPLEMENTED — WINDOWS/EDGE VALIDATION REQUIRED**

## Scope and provenance
- Starting checkpoint: `Sound_Factory_RC180am_Splice_Prototype.zip`, derived from authoritative untouched RC180ae.
- Result: RC180an listening-test branch; not a consolidated Sound Factory baseline.
- RC180ae and the original RC180am ZIP were not edited. No changes from RC180ah–RC180al were merged.
- Only import interface, import handling and tests/label changed. Existing `splice-foundation.js`, splice DSP, playback engine and recorder remain byte-identical to RC180am.

## Import path
1. Press **STOP**, then **IMPORT WAV** in the existing Sound Factory navigation bar (beside LOAD TAPE).
2. Enter destination track **1–4** in the small prompt; choose a `.wav` file.
3. Validate RIFF/RF64/WAVE signature and filename; decode with the existing `AudioContext.decodeAudioData()` method.
4. Require nonempty mono or stereo PCM; reject non-finite decoded samples. Decode failures do not replace tracks.
5. For occupied tracks, prompt explicitly before overwriting that *track only*.
6. Commit decoded `AudioBuffer` directly to `trackAudioBuffers[i]` — authoritative original source PCM. Initialise `sourceStart=0`, `sourceEnd=null`, `audioRegionDuration=null`, and legacy `loopStart=0`; clear that track's ARM/preview, redraw track display and save UI state.
7. The existing `physicalPlaybackBuffer()` builds physical tape from original PCM and normal source-window state, then `loopProcessedBuffer()` / RC180am SPLICE provide derived playback through the original single playback reader.

**No microphone, AudioWorklet recorder, recording write path or printed playback effect is involved in import.** No automatic splice activation; RC180am remains off by default until `SFSplicePrototype.set(...)` is invoked.

## Tape geometry and format behaviour
- Original stereo channels remain separate; mono stays mono.
- The context decoder may resample to its AudioContext sample rate. Both output rate and duration are reported on successful import; no bespoke resampler added.
- WAV shorter than physical tape leaves the remainder blank. Exactly filled source reaches the existing physical splice. Longer WAV retains the complete decoded original; only the normal source window and physical capacity are presented. Import does not change Fixed/Polyloop geometry or the other three tracks.
- REV, FRS, 1/2-speed, Scrub and Rotation Patterns continue through existing playback functions. No WAV-specific reader/tape clock/boundary.
- `SAVE TAPE` already serialises original track PCM via `audioBufferToTapeData(trackAudioBuffers[i])`; `LOAD TAPE` restores it using `tapeDataToAudioBuffer`. The single-slot `last-saved-tape` workflow is unchanged.
- Session integration was not changed or guaranteed; no broader Session persistence work performed.
- Import is intentionally STOP-only to prevent destroying an actively playing/recording track source during this UAT checkpoint.

## Verification
- RC180am existing unit tests: 395 passing (as established by the source baseline and reproduced before version-label changes).
- RC180an complete suite: **401 passed, 0 failed**, including 6 new targeted tests for mono/stereo, source assignment, track isolation, replacement confirmation, invalid files, stopped-state safety and existing playback/splice/persistence integration.
- The four historical RC180am label assertions were updated to RC180an. No unrelated test assertions changed.
- JavaScript syntax check passed; splice foundation source unchanged.
- **Live browser microphone/playback, REAPER WAV decoding, manual listening, and Windows/Edge 16-bit, 24-bit, 32-bit float format testing were not executed**. Do not treat static/VM tests as actual Web Audio testing.

## Files changed relative to RC180am
- `index.html`: prototype import button, hidden file input and RC180an UAT label.
- `fourtrack-wireframe.js`: small `importWavSourceToTrack` function + UI event handling.
- `tests/unit/rc180an-wav-import.test.js`: six targeted tests (new).
- Four legacy unit test files: RC label assertion updated (`rc179a-repair`, `rc180ac-main-panel`, `rc180u-tilt-spread`, `rc180x-lower-margin-layout`).
- `RC180an_CLEAN_WAV_IMPORT_STATUS.md` and `RC180an_WINDOWS_UAT.md` (new documentation).

## Deferred / limitations
- Multiple named tapes, general portable tape files, Undo, final import UI, Track-O-View redesign, Source Edit redesign, recording pop fixes, and Hot ARM branch merge are excluded.
- Existing load/save is still one IndexedDB tape slot. Save a tape only when overwriting that slot is acceptable.
- Standard RIFF/RF64 signatures pass preliminary validation; actual format/codec support depends on Edge's `decodeAudioData` implementation. No format beyond the exercised VM contract has been certified.
- WAV import replaces original track source non-destructively during playback, but the previous source is not retained as an undo snapshot; occupied-track confirmation prevents silent replacement.

**Next step: manual Windows/Edge audition using clean WAVs made in REAPER. Stop after the result; do not proceed to final splice UI.**
