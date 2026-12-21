# RC180bh — Windows UAT checklist

1. Play forward, then open EDIT during playback: blue 1 px line should appear at the current physical tape position, not zero.
2. Confirm blue line travels left-to-right across the stationary EDIT waveform.
3. Toggle REV: audio reverses, blue line does not jump or mirror and continues left-to-right.
4. Close EDIT: normal RC180bg moving waveform should still travel right-to-left in REV and left-to-right forward.
5. STOP and PAUSE: line stays at current position; resume continues.
6. Verify physical wrap right-edge to left-edge over several revolutions.
7. With a short source on longer physical tape, confirm line traverses the blank portion.
8. Verify FRS, half speed, and multiple tracks/Polyloop with different lengths.
9. Listen to normal REPLACE/SOS recordings for clicks, pops, thumps and timing changes.

Do not consider automated Node tests a substitute for listening and Windows browser UAT.
