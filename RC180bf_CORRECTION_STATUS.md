# RC180bf — Windows UAT candidate

Starting checkpoint: RC180be. Verified baseline: 484 unit tests passed, zero failed.

Changes: Removed four visible Tape Edit COMMIT buttons; substituted REDO. Added bounded 10-step per-track redo state, conventional forward-branch invalidation, commit undo/redo source reference restoration, and redo clearing on accepted recording, CLEAR, WAV import and Load via existing tapeEditReset path. Existing internal source-only commit renderer retained. Changed recording modal choices to APPLY & RECORD, DISCARD & RECORD, CANCEL; retained original internal apply/discard implementations. Escape/dismissal remain CANCEL; Enter remains suppressed.

Production files changed: index.html, fourtrack-wireframe.js, style.css. Existing test files updated solely for new checkpoint version and changed approved modal choice; six focused tests added to tests/unit/rc180bd-tape-edit.test.js.

Final executable unit suite: 490 passed, 0 failed (484 starting + 6 new). Browser Playwright regression: NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE. Windows microphone/audio listening UAT: NOT EXECUTED. No assertion of audible correctness or real browser testing.

Source diff: No changes to AudioWorklet, writePcmFrame, rec.writeSample, destination mapping, SOS formula, physicalPlaybackBuffer, transportSnapshot or tape clock. Internal tapeEditRenderCandidate renderer unchanged. Internal tapeEditCommit reused unchanged. Changes restricted to Tape Edit state/history, button wiring, modal terminology, HTML/CSS, test expectations and checkpoint labels.

Undo/Redo histories are runtime-only, per track, capped at 10. Undo/Redo source generations are referenced, not PCM copied for parameter edits. Recording barrier remains the original rec.samplesWritten>0 accepted-publication behavior. All pre-recording history is cleared at the accepted barrier. Save/Load behavior unchanged.

Windows UAT remaining: actual drag gesture coalescing, modal keyboard and focus, multi-track REC, SOS, REPLACE, empty recording, Save/Load audible edit state, source-generation lifecycle/memory, click/pop/gain listening, real browser layout and transport behavior. Not an accepted baseline. Stop for user UAT.
