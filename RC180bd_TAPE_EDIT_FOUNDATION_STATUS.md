# RC180bd — Tape Edit Foundation — Windows UAT Candidate

## Authority and scope

Starting checkpoint: `Sound_Factory_RC180bc_Corrected_Version_Label.zip`. The protected original archive was not modified. This is a derived RC180bd **Windows UAT candidate**, not an accepted release.

## Implemented

- Per-track source-edit baseline, `editDirty` derivation, and a three-entry hybrid Undo stack. Parameter changes store small snapshots; COMMIT retains a prior AudioBuffer reference only while undoable.
- Source-only COMMIT: selected START/END source window, source fade-in/out envelopes and source gain are rendered into a new PCM buffer. The original remains untouched until candidate validation succeeds. On success the committed source becomes the track source and live edit parameters reset to neutral. Original PCM remains available via COMMIT Undo until discarded or an accepted recording crosses the barrier.
- Independent per-track Undo buttons, and COMMIT controls in existing Tape View lanes; no new panel or lane-height change.
- One Undo entry per completed source-window/fade/gain drag gesture, rather than one per pointer move.
- Dirty-edit REC gate offers COMMIT, DISCARD or CANCEL for all armed dirty tracks; no silent auto-commit. The existing arm-selection prompt is completed before the dirty check.
- Recording barrier: `samplesWritten > 0` AND accepted publication. Continuous SOS monitor and final STOP publication are both observed, idempotently per recorder. Silence over silence counts; zero-write STOP does not clear history. The final STOP path preserves source edit values on a zero-write recording.
- Save Tape serializes current source edits plus an optional committed-edit baseline; no temporary Undo history or previous source generations are serialized. Legacy missing fields default to clean baseline. CLEAR and WAV import reset Undo/edit state.

## Important architectural boundaries

COMMIT does **not** call `physicalPlaybackBuffer`, `loopProcessedBuffer`, SPLICE, the mixer, effects, Machine Character, Automatron, or Master. It renders only source PCM, source selection, fade envelopes and source gain. Physical loop duration is not modified, blank tape is preserved by the existing derived playback buffer, and source material longer than physical tape remains available if START/END selects it. Stereo channels are rendered independently at identical sample coordinates.

## Verification

- RC180bc original unit baseline: **462 passed, 0 failed**.
- RC180bd original unit suite: **462 passed, 0 failed** (six existing *version-label expectations* were updated from RC180bc to RC180bd, preserving their assertions).
- New focused RC180bd unit tests: **16 passed, 0 failed**.
- Total unit suite: **478 passed, 0 failed**.
- Source-diff audit: `writePcmFrame`, `startTrackRecording`, `physicalPlaybackBuffer`, `transportSnapshot`, and `ensureRecorderWorklet` are byte-identical to authoritative RC180bc. The only additions to continuous SOS and STOP are accepted-publication bookkeeping and preservation of edit state for zero-write STOP. No recording math, SOS scaling/clipping, PCM destination mapping, transport or playback DSP was modified.
- Browser specifications: unchanged.
- **PLAYWRIGHT BROWSER REGRESSION: NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE.** Project requires `@playwright/test` 1.55.1; npm registry access previously failed. Do not interpret as browser test pass or failure.
- **MANUAL WINDOWS AUDIO UAT REQUIRED.** No Windows audio-interface listening or actual browser end-to-end test has been performed.

## Remaining gates

Run unchanged Playwright browser suite using the project's exact `@playwright/test` 1.55.1 when available. Complete the accompanying Windows UAT checklist, including repeated clean REPLACE and SOS recording and click/pop/timing comparisons, before accepting RC180bd as a production baseline.

No automatic recording repair, crossfade, CUT, STRETCH, PITCH LOCK, JOIN or unrelated new features are included.
