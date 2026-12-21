# RC180bt — POLYLOOP TRIM TAPE (UAT)

Base: authoritative RC180bs-dev-remove-bounce-proof-panel-uat(1).zip.

## Change
- Explicit Polyloop TRIM TAPE button inside each track’s EDIT view.
- STOP-only; active when an established track's selected source interval is shorter than physical tape.
- Confirmation with track and target time; cancel leaves all state unchanged.
- Confirm changes only the track's authoritative physical `loopLength` via `commitLoopRegionEdit`, wrapping out-of-range playhead positions.
- Original PCM and Source Edit / Time Stretch settings are left untouched.
- Subsequent normal Source Edit END changes do not extend physical tape. ALT+END stretching beyond physical capacity now extends tape (never shortens it).
- Standard shared playback/splice/reverse/rotation/speed/bounce and saved tape consumers continue reading authoritative loop length.

## Regression
- Original baseline unit suite: 825 tests; 817 pass; 8 fail due to absent historical checkpoint ZIP fixtures.
- RC180bt corrected unit suite: 840 tests; 832 pass; same 8 historical-archive-dependent failures.
- 15 focused executable integration tests pass (seven original TRIM tests plus eight ALT-stretch/ownership tests).
- Historical test expectations for the old RC180bs label and legacy automatic END extension were updated to the RC180bt UI/approved explicit-trim semantics.
- No historical archives were fabricated. No production code was changed simply to hide missing fixtures.
- Byte-identical (to supplied base): startTrackRecording; stopTrackRecording; derivedSourceMaterial; renderIsolatedBounceProof.
- Node syntax check passes. Browser automation unavailable; Windows/Edge UAT required.

## Windows/Edge UAT
1. Establish a long Polyloop, edit END earlier, PLAY without TRIM TAPE: original physical loop and blank remainder stay.
2. STOP; TRIM TAPE; CANCEL: physical length unchanged.
3. Confirm TRIM TAPE: only that track's physical tape/splice shortens.
4. PLAY: audible track wraps at new physical boundary; other tracks unchanged.
5. REV; Rotation Pattern; FRS; ½ SPEED: repeat on shortened loop.
6. ALT+END Time Stretch after trim: when derived output exceeds tape, physical loop extends to fit; compression never automatically shortens tape.
7. SAVE TAPE and LOAD TAPE: shortened physical boundary persists, removed tail never resurrects.
8. Internal Bounce: render with trimmed track; verify shortened revolution in output.
9. Optionally save/load Whole Session and verify physical duration.

## Cautions
- This is a UAT candidate, not Windows/audio-engine acceptance; manual audition is mandatory.

## ALT+END Correction
- Stretching beyond current physical boundary extends that track through authoritative loopLength and commitLoopRegionEdit. No automatic physical shortening.
- EDIT now labels preserved SOURCE and a distinct dashed PHYSICAL SPLICE marker; original PCM waveform remains available.
- Windows retest: EDIT visual, 4–5s trim, ALT+END 200%, compression no shrink, Save/Load, Internal Bounce.
