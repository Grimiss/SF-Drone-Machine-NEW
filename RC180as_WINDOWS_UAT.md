# RC180as — quick Windows UAT

1. Load an existing tape or import a clean WAV. Check `TRACK 1 · 10.0s` refers to physical loop length (and empty tracks only show `TRACK n`). Verify old `RECORDED` text is absent from mixer strips.
2. Watch sixteen coloured rotation circles under the `ROTATION PATTERN` heading. The **white rounded square** should move 1→16→1 (including OFF steps). Check ALL, RND, manual custom and independent Polyloop loops. Check Save/Load, including an older 12-step tape if available.
3. While playing, press EDIT on TRK1. **Only TRK1** should switch to a full-source view. Drag START, END and the selected window; check DONE, then enter TRK2's EDIT without stopping other tracks. Verify source outside the selected window still exists, blank tape remains blank, and physical loop duration doesn't shrink.
4. Drag the SOURCE GAIN line up/down; the source should get louder/quieter while the regular LEVEL fader stays put. Double-click the line for 0.0 dB. Check it in normal and Edit views, with Auto Mix, REV, ½ SPEED, FRS, mono/stereo audio and scrub. Test Save Tape/Load Tape and legacy tapes. Check WAV replacement or CLEAR resets Source Gain to 0 dB.
5. Check the waveform retains its stable shape, scrolls LEFT→RIGHT in forward play, retains its single outlined direction arrow, and reverses coherently in REV. Confirm original MUTE/SOLO and CLEAR still work.
6. Make one ordinary recording/overdub and listen for the previously intermittent bassy pops. If the issue returns consistently, stop and report the exact reproduction sequence; this checkpoint does **not** change recording DSP.

Manual Windows audio/visual acceptance remains required.
