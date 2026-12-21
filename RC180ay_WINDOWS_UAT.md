# RC180ay — Windows/Edge Tape View Quick UAT

1. Check the **TAPE VIEW →** header and ALL/RND alignment on all four tracks.
2. Import a clean WAV. Toggle EDIT on/off; test START, END, whole-window move and Source Gain.
3. Drag Fade In / Fade Out length handles and then curve handles. Listen to the same audio at short and long fades. Note that **CROSSFADE and STRETCH are not implemented**.
4. On a 10 s physical loop, select only 5 s of source: verify 5 s audible + 5 s genuinely blank.
5. Try a stereo WAV, REV, Focus/Relax/Sleep and ½ SPEED; compare the same SPLICE settings to the prior checkpoint.
6. Confirm no waveform shimmer, visual playhead alignment and unchanged rotation behavior.
7. Save/Load Tape. Check old tapes still load, new fade state survives and CLEAR resets it.
8. Record/overdub, then listen for pops and check ARM/SOS/INPUT lock and MUTE/SOLO.

Windows UAT is required before accepting RC180ay as the next development baseline.
