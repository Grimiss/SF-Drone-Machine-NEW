# RC180bp — Shared Physical Tape Preparation Boundary

Windows UAT checklist — mark PASS / FAIL and describe any audible difference.

1. **Known-good tape:** Load an existing tape; PLAY and STOP. Check for unexpected silence, distortion, clicks, or changes.
2. **Source vs tape:** Play source material shorter than its physical loop. Verify the remaining section stays genuinely silent and loop timing is unchanged.
3. **REV:** Compare forward and reverse playback; check audible content, waveform relationship, and source-window boundaries.
4. **Speed:** Check Focus normal and half speed; sample Relax and Sleep. Confirm the established natural pitch/varispeed changes.
5. **Fixed Loop:** Record a short Fixed Loop, then play it back repeatedly.
6. **Polyloop:** Use two tracks with different loop lengths; check each returns at its own boundary.
7. **Erase head:** Compare OFF/neutral with active erase-head processing; verify the source is not permanently changed.
8. **SPLICE:** Compare OFF, CLEAN and ROUGH; vary LENGTH and MIX. Listen for unexpected new clicks or discontinuities.
9. **Source integrity:** Change REV, speed, erase-head and SPLICE settings repeatedly, then verify the original recording/source remains intact.
10. **Recording:** Record several short passes and replay them. Listen for historical bassy clicks/pops or corruption.
11. **MUTE/SOLO:** Check immediate MUTE and SOLO operation; MUTE must work without first pressing SOLO.
12. **Save/load:** Save a representative tape, reload it, and verify playback and loop behaviour.

Report any FAIL with the track number, loop mode, settings and steps to reproduce. RC180bo remains the authoritative release until this Windows UAT passes.
