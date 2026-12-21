# Sound Factory RC180n — Polyloop END extension and reverse EDIT display

Baseline: RC180m. Original baseline ZIP unchanged.

## Changes
- Polyloop EDIT can drag source END beyond the existing physical loop capacity, constrained by remaining source PCM and a 120-second physical-revolution limit at the current effective track rate. On commit, only that track's physical loop duration (`tr.loopLength`) is updated from selected source duration divided by effective source-read speed. The existing `commitLoopRegionEdit` reanchors the shared tape clock and replaces only the affected playback reader; Fixed Loop physical duration is not altered.
- EDIT mirrors the entire source waveform under REV; selection, dimmed areas, START/END positions, drag coordinates and source playhead are mirrored consistently. The authoritative PCM is not rewritten.
- Existing recording guard remains in place.

## Files edited
- fourtrack-wireframe.js
- index.html (build identifier)
- tests/unit/aud-f1-loop-region.test.js (updated expectation for Polyloop-specific physical-region mutation)
- tests/unit/rc180m-source-window.test.js (updated expected contract)
- tests/unit/rc179a-repair.test.js (updated build label)
- tests/unit/rc180n-poly-reverse.test.js (new focused assertions)
- RC180n_POLY_END_REVERSE_STATUS.md (new)

## Verification
- 313 / 313 Node automated tests passed, including five new RC180n tests.
- JavaScript syntax validation passed.
- ZIP root index.html and CRC validation passed.

## Limitations / Windows manual UAT
- No live Web Audio listening, Windows GUI drag, or microphone tests were run.
- Drag Polyloop END outward with long enough source, confirm selected track's physical splice moves and no other track is affected; repeat at FRS speeds and half speed. Check 120-second cap, STOP/PLAY, source preservation and save/reload.
- In REV, confirm complete waveform is visually mirrored and START/END/window drag and playhead track audible reverse playback.
- Confirm Fixed Loop END remains bounded without moving global splice; listen for clicks during live reader replacement.
- This correction doesn't implement stretch DSP, graphical fades or Stage 2 editing.
