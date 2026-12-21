# Sound Factory — Test Tape Auto-Load UAT

Based on `Drone_Machine_v1_4_MD02b_Speed_Cap_Defaults_UAT.zip`.

## Change

On page startup, the app automatically invokes the existing LOAD TAPE code path, reading the most recently saved four-track tape from the existing browser IndexedDB slot (`sound-factory-4track-tapes` / `last-saved-tape`). No new save or data format is introduced. The load restores recorded PCM, source/loop metadata and shared FX settings exactly as the manual LOAD TAPE operation does. Transport remains STOPPED. The existing LOAD TAPE and SAVE TAPE buttons remain unchanged.

If no saved tape exists, the startup auto-load is silent and the app starts normally. If loading fails, it reports an error only in the browser console; manual LOAD TAPE continues to show its normal messages.

## Limitations

This setting is a test convenience, not a bundled tape: the saved tape is stored in your existing browser's IndexedDB, not inside this ZIP. To pick up the same saved tape, open the app under the same browser and origin as before. If launching under a different URL or origin, save the tape there once first. Automatically restoring a tape also restores explicitly saved FX values, which may differ from new-session factory defaults. This build does not automatically start playback.

## Files changed

- `fourtrack-wireframe.js` — startup listener and quiet-mode branch in existing tape load path.
- `TAPE_AUTOLOAD_UAT.md` — these notes.

No FX DSP, routing, recording, cassette layout, stored audio, or saved tape format changed.

## Test checklist

1. Open the app in the same browser/location where a four-track tape was previously saved. The waveforms/track titles should appear without pressing LOAD TAPE.
2. Press PLAY manually and verify audio/FX; auto-load itself should not play.
3. Press STOP, make a change and SAVE TAPE. Reload the app and verify the saved state restores.
4. Try an origin/browser without saved tape: it should open empty without an error alert.
5. Verify LOAD TAPE still works manually.

## Testing

`node --check fourtrack-wireframe.js` passed.

`node --test tests/unit/*.test.js`: 1,067 passed, 30 failed — exactly matching original MD-02b baseline in this environment. The failures are existing historical test failures. Windows browser startup and audio are pending user verification.
