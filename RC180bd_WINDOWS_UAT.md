# RC180bd — Windows / Edge Tape Edit Foundation UAT

Use disposable tapes and save any important material first. **This is a candidate build, not an accepted baseline.** Run in Edge with your normal audio interface and listen over several loop revolutions.

## Source-only COMMIT

- [ ] Import clean mono WAV; adjust Source Gain (+3 dB); COMMIT; confirm audible gain stays consistent, Source Gain reads 0 dB, and no double gain occurs.
- [ ] Source Gain negative value; COMMIT; compare amplitude before/after.
- [ ] Move START and END; COMMIT; confirm new source starts at zero and old excluded PCM is recoverable by immediate UNDO.
- [ ] Source Fade In; COMMIT; confirm fade remains audible but live Fade In resets.
- [ ] Source Fade Out; COMMIT; confirm fade remains audible but live Fade Out resets.
- [ ] Combined START/END, Fade In, Fade Out and Source Gain; COMMIT; compare playback before and after.
- [ ] COMMIT while SPLICE is ON and deliberately ROUGH; confirm no SPLICE coloration is permanently printed into the source.
- [ ] Repeat COMMIT/UNDO with Tape Type, Condition, Character, AGE, Mic Sim, Speaker Sim, Global FX, Automatron, EQ, Filter, AUX and Master active; none should be printed into committed source PCM.
- [ ] Confirm stereo channels remain distinct and correctly timed.
- [ ] Test source shorter than physical loop: silence/blank tape must remain, no premature repetition.
- [ ] Test source exactly physical loop length and source longer than loop; physical loop duration must not change.
- [ ] Check REV, Focus, Relax, Sleep and half-speed; no new loop/splice boundaries or accumulated timing drift.

## Undo and dirty-edit recording gate

- [ ] Make three separate edits; UNDO three times and confirm reverse order; fourth UNDO unavailable.
- [ ] Make more than three edits; confirm only three most recent are undoable.
- [ ] One continuous Source Gain/fade/window drag counts as one Undo step.
- [ ] COMMIT then UNDO; confirm original PCM and pre-COMMIT edit state are restored.
- [ ] Confirm UNDO is accessible outside EDIT mode and COMMIT is accessible within EDIT.
- [ ] Dirty Edit then REC: CANCEL leaves PCM and edit state unchanged.
- [ ] Dirty Edit then REC: DISCARD restores committed source state before recording.
- [ ] Dirty Edit then REC: COMMIT accepts source edit before recording.
- [ ] Arm two dirty tracks; verify the decision covers both and other tracks are unaffected.
- [ ] Start REC with no armed track; select a dirty track from the arm prompt; verify dirty-edit protection still runs.

## Recording-barrier / regression

- [ ] COMMIT → REPLACE with real samples → STOP: pre-recording COMMIT Undo must be cleared.
- [ ] COMMIT → SOS with real samples → STOP: pre-recording COMMIT Undo must be cleared.
- [ ] If practical, REC → STOP with no samples written: previous Tape Edit Undo must remain.
- [ ] Silence-over-silence with real writes and accepted PCM: pre-recording Undo must clear.
- [ ] Continuous SOS over several revolutions: no repeated/history-corrupting cleanup.
- [ ] Two armed tracks with different outcomes: barrier remains independently track-owned.
- [ ] Several ordinary REPLACE recordings: listen for low-frequency clicks, pops, dropouts, misplaced audio or timing changes.
- [ ] Several ordinary SOS recordings: listen for clicks, pops, dropouts, misplaced audio, timing changes and unexpected level changes.
- [ ] Confirm original recording duration, one-pass/continuous behaviour, ARM/SOS lock and playback remain intact.

## Persistence / source replacement

- [ ] Make uncommitted Source Gain, START/END and fade edits; SAVE TAPE → LOAD TAPE; audible edit must remain, Undo stack should start empty.
- [ ] After LOAD TAPE, COMMIT remains available for saved dirty edits.
- [ ] Load a legacy RC180bc tape; verify PCM, loop length and edit defaults.
- [ ] CLEAR one track; confirm its PCM, editDirty, Undo, metadata and previous generation are cleared, with other tracks intact.
- [ ] Import WAV over occupied track, confirm replacement, then verify Undo and dirty state reset.
- [ ] Cancel occupied-track WAV replacement; original PCM and edit state remain.
- [ ] Repeat on all four tracks, including independent Polyloop lengths.

## Outstanding browser automation

- [ ] Run existing unchanged `npm run test:browser` using project-local `@playwright/test` **1.55.1** and compatible Chromium; record full results.
