# RC180bi — Windows UAT

1. Open EDIT with REV off. Identify waveform features and START/END/fade handles.
2. Toggle REV. Verify the waveform and edit handles DO NOT flip or move.
3. Play a recognisable recording forward; blue line should follow the audible material START to END.
4. Trim a source, e.g. START 2s / END 7s on a 10s physical tape. Verify blue line hides during remaining blank tape and reappears at next revolution.
5. Enable REV: audio remains reversed, blue line moves END to START on the unchanged waveform.
6. Toggle REV during PLAY. The blue line may jump to match audible remapping, but waveform/handles must stay fixed.
7. Check source gain, fade handles, and START/END dragging with REV enabled.
8. Test FRS, half-speed, STOP/PAUSE, loop wrap, and several tracks / Polyloop lengths.
9. Close EDIT; confirm accepted normal TAPE VIEW waveform directions (forward left-to-right, REV right-to-left).
10. Make REPLACE and SOS recordings and listen for regressions.

Do not accept RC180bi as the next authoritative baseline until Windows UAT passes.
