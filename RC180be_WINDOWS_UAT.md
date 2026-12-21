# RC180be — Windows UAT checklist

**Status:** Candidate only. RC180bd remains the rollback baseline until acceptance.

## New modal
- [ ] Clean armed recording starts with no modal.
- [ ] Dirty TRK1 → REC opens one Sound Factory panel identifying TRK1, with explanatory text and three buttons.
- [ ] COMMIT applies existing edits then starts recording; failed COMMIT must not start recording.
- [ ] DISCARD EDITS restores existing committed tape and starts recording.
- [ ] CANCEL preserves tape, edit parameters and Undo history and does not record.
- [ ] Escape and backdrop dismissal behave like CANCEL.
- [ ] Enter alone does not choose COMMIT or DISCARD EDITS.
- [ ] Two dirty armed tracks appear together, e.g. TRK1, TRK3; clean armed tracks continue with the chosen decision.

## Undo
- [ ] 11 distinct edits on one track leave exactly 10 available Undo steps.
- [ ] One long drag consumes only one step: START, END, Source Gain, Fade In/Out duration and curve.
- [ ] Seven distinct source edits then COMMIT: Undo COMMIT, then Undo earlier edits through START.
- [ ] TRK1 Undo does not change TRK2 Undo.
- [ ] Accepted REPLACE or SOS recording clears all pre-recording Undo for that track; empty recording does not.
- [ ] Save/Load restores uncommitted edit sound and parameters but resets runtime Undo history.

## Protected foundation and listening
- [ ] Source Gain, START/END, Fade In/Out, combined edit → COMMIT; COMMIT Undo.
- [ ] SPLICE remains excluded from COMMIT.
- [ ] CLEAR and WAV import behave as RC180bd.
- [ ] Multiple REPLACE recordings and continuous SOS, including physical wrap: listen for clicks, pops, bass thumps, timing changes, and gain changes.
- [ ] Fixed Loop, Polyloop, REV, FRS, ½ SPEED, Rotation Patterns, Save/Load and waveform behavior unchanged.

**Outstanding:** Existing Playwright suite with @playwright/test 1.55.1 when available. Not executed in this environment.
