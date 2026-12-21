# Sound Factory RC180ay — TAPE VIEW Completion Pass (Partial, Windows UAT Required)

## Starting point and baseline

- Source: verified RC180ax Stage A ZIP, preserving RC180aw accepted waveform alignment (and RC180au-derived branch).
- Automated source suite before modifications: **437 passed, 0 failed**.
- RC180at remains the separate, protected clean-recording rollback checkpoint. This ZIP is not promoted as the accepted v1.0 baseline.

## Implemented

1. **TAPE VIEW terminology:** visible original label, shared-screen title, ARIA and tooltips updated to TAPE VIEW. Internal IDs/functions and historical technical reports left unchanged.
2. **Header alignment:** TAPE VIEW title immediately to the left of the original directional arrow, same horizontal line, restrained grey. Arrow shape, size, direction behaviour and 60% opacity maintained.
3. **ALL/RND:** positioned with a CSS grid using the identical second row as all sixteen rotation LEDs; no LED repositioning or logic changes. Windows pixel-level check pending.
4. **Graphical Source Edit fades:** graphical Fade In and Fade Out length handles and curve handles in the existing non-expanding inline editor. Drag handle horizontally to set duration, drag curve handle vertically to change concavity/convexity. Playback reader is rebuilt via the existing derived buffer path upon finishing a drag; no tape re-anchor or new scheduler.
5. **Non-destructive faded playback:** `applySourceEditFades` is local to `physicalPlaybackBuffer()`. It applies a shared-channel envelope to the copied, selected source PCM and passes the same derived buffer onward through the existing `loopProcessedBuffer()` and SPLICE path. Authoritative trackAudioBuffers remain unchanged.
6. **Persistence:** Fade In/Out durations and their curve states included in the existing Save Tape state. Legacy recordings default all fades to zero; importing/clearing/replacing a source resets fades. Existing SOS additive overdubbing does not automatically clear existing fade state.

## DSP details and limits

- Fade curve maps `-1..+1` continuously to a power exponent `4^curve` (1 is linear).
- Each fade is capped to at most half the occupied source audio region. Source region duration and physical tape revolution duration remain distinct.
- Fade processing only affects occupied source samples. Blank tape is never populated and source is never automatically repeated, moved, stretched or shortened.
- Exactly 10-second physical tape with 5 seconds selected source remains 5 seconds audio + 5 seconds blank.
- Fade parameters default to 0/off, so existing tape sound is preserved unless the user drags a fade.
- REV, FRS, half-speed, Fixed Loop and independent Polyloop timing retain the existing reader and clock; physical SPLICE DSP is unmodified.

## Architecture gate — deliberately not implemented

- **True linked CROSSFADE and circular physical-boundary overlap:** requires a verified complementary overlapping audio envelope integrated safely with the existing SPLICE continuity processor; a pair of ordinary fades alone would not constitute a true crossfade. Thus no misleading CROSSFADE button has been introduced.
- **Overlap using extra original source beyond the source window:** not implemented; creating a second source reader/scheduler or silently manufacturing source material would violate the approved physical tape model.
- **Pitch-preserving STRETCH:** no established pitch-preserving offline/cached implementation exists in this checkpoint. Ordinary resampling changes pitch and is explicitly prohibited as a substitute. No STRETCH control has been added.
- No automatic Stretch under any operation.

## Changed production files

- `index.html`: visible title and four edit-lane fade handles, checkpoint identification.
- `style.css`: minimal title/arrow and Rotation Pattern row positioning; inline edit fade overlay and drag handles.
- `fourtrack-wireframe.js`: UI rename/label, non-destructive fade function inside derived-buffer construction, fade state defaults/persistence/import/CLEAR lifecycle and graphical control listeners. Existing recording PCM writer and AudioWorklet bodies untouched.
- New targeted test file: `tests/unit/rc180ay-tape-view-fades.test.js`. Version-only updates to six prior test assertions.

## Verification

- Original suite: **437/437 passed**.
- Final full suite: **450/450 passed**, 0 failed (including 13 added focused tests).
- JavaScript syntax check passed.
- ZIP integrity to be checked after packaging.
- Local Chromium visual smoke attempt could not produce a screenshot; **manual Windows/Edge visual and audio UAT required**.
- No claim that Windows audio timing or subjective fade quality has been validated.

## Windows UAT

1. Confirm TAPE VIEW label sits immediately to the left of the arrow; arrow shape/direction/opacity unchanged; no lane geometry change.
2. Verify ALL/RND button centers align horizontally with the 16 rotation circles for TRK1–TRK4; ALL and RND still work.
3. Open EDIT and confirm exactly one lane edits, EDIT lights, and another EDIT click exits. Other tracks remain visible.
4. With one known-clean imported 10-second WAV and a 10-second physical loop, drag Fade In and Fade Out handles independently. Curve handles should change audible/visible curvature. Defaults should be neutral before dragging.
5. Select five seconds of audio on a ten-second tape; the other five seconds must remain silent/blank, without early repetition.
6. Check fade playback with an 80 Hz drone, transient, stereo WAV, REV, FRS and half speed. Ensure SPLICE is unchanged and there are no unintended clicks.
7. Verify Source Gain still changes waveform height but LEVEL and Automatron LEVEL do not; ordinary playback stays shimmer-free and aligned with the head.
8. Save Tape, reload, confirm fade settings and original PCM preservation; load an old tape and confirm default zero fades.
9. Test a fresh basic recording, SOS overdub, INPUT/ARM/SOS lock, MUTE/SOLO and WAV import for regressions. Listen for historical low-frequency pops.

**STOP: No additional features are authorised automatically after Windows UAT.**
