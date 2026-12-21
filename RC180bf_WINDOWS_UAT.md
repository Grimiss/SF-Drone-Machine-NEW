# RC180bf Windows UAT checklist

- [ ] Confirm RC180bf visible label and title.
- [ ] TAPE VIEW shows UNDO and REDO, no visible COMMIT; lane height unchanged.
- [ ] Change START, END, fades and Source Gain; undo/redo 10 stages and branch after new edit.
- [ ] One long drag consumes one Undo step; Redo reapplies entire drag.
- [ ] Dirty REC modal: APPLY & RECORD, DISCARD & RECORD, CANCEL; no native typed prompt.
- [ ] Escape, backdrop and accidental Enter cancel safely.
- [ ] Multi-track armed dirty modal identifies tracks and preserves independent history.
- [ ] APPLY & RECORD / DISCARD & RECORD source correctness; failed/empty REC preserves appropriate history.
- [ ] SOS and REPLACE across loop boundaries; listen for clicks, thumps, timing/gain changes.
- [ ] Save uncommitted edits, Load restores sound/edit state with empty Undo/Redo.
- [ ] Playback, REV, FRS, half speed, SPLICE, effects do not apply source edits.
- [ ] CLEAR and WAV import reset Undo/Redo.
- [ ] Check memory retention with repeated Undo/Redo and commit cycles.

Playwright browser suite not executed in build environment; these items remain unverified.
