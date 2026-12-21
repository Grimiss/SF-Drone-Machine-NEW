# RC180bj Windows UAT — Live EDIT Preview

1. Open EDIT with a recognisable waveform. Move START and END inward and outward: original source remains fixed, excluded areas stay visible but dim, boundaries follow while dragging.
2. Lower, raise and reset Source Gain: selected waveform shrinks, grows and returns to unity live; changing track LEVEL must not change it.
3. Drag Fade In/Out durations and curves: the waveform tapers live at the correct ends, with curve shape changes. Combine trims, gain and both fades.
4. UNDO and REDO several edits: preview follows each restored state. Close/reopen EDIT and Save/Load Tape: preview reflects retained edits.
5. Play forward and REV: EDIT waveform stays stationary and unflipped; the blue line remains aligned with audible material (START→END forward, END→START REV), disappearing over genuine blank tape.
6. Close EDIT: normal TAPE VIEW retains left→right forward and right→left REV movement. Record ordinary REPLACE/SOS and listen for regressions.

If any check fails, retain RC180bi as the accepted rollback checkpoint and report the precise steps.
