# FX LAB DREAM / Dattorro Worklet — Windows UAT

## Scope
Replaces only FX Lab's internal REVERB processing *when the genuine adapted Dattorro AudioWorklet initializes*. Retains original four-comb network as a safe audible fallback. Global convolution reverb, `Assets/audio/irs/04_ST_Hall_05.wav`, cassette PNGs/mechanics, recording and other FX are unchanged.

## Verified engine and source
Source: https://github.com/khoin/DattorroReverbNode (public domain + no liability), original `dattorroReverb.js` blob SHA `05ce3a294b380b731052fd2c70b63ae2c905dff5`. Local `dream-dattorro-worklet.js` adapts the original coupled modulated Dattorro tank algorithms for allocation-controlled stereo processing, wet-only output and freeze. See `THIRD_PARTY_DATTORRO_NOTICE.txt`.

## Starting on Windows
Extract the full ZIP. Run the included app from a local HTTP origin, not `file://`, to ensure `audioWorklet.addModule()` can load the local processor. From inside the `Drone_Machine_DM-P06R-PC04` folder use `py -m http.server 8000` then visit `http://localhost:8000/` in Edge or Chrome. Keep the server window open while testing.

## What to check
1. Load/record material on TRK1; PLAY, open FX LAB, press AUDITION on REVERB, and confirm audible stereo tail. The editor subtitle must report **REVERB: DREAM DATTORRO**, not FOUR-COMB FALLBACK.
2. Test SIZE, COLOUR, DAMP and MIX from 0–100%. Adjust while playing; ensure meaningful change and no obvious clicks.
3. Start a sustained tail, select FREEZE ON; new input should not keep accumulating, while the current reverberant field sustains. Switch FREEZE OFF and verify natural decay. Check long freeze for level stability.
4. Repeat with all four tracks simultaneously; freeze TRK1 alone and verify the other three remain independent.
5. Check REVERB and LAB bypass, AUDITION, loop transitions, REV, speed changes and playback restart.
6. SAVE TAPE with FREEZE ON. Reload: FREEZE toggle should restore but the actual frozen audio is *not* saved. Unfreeze/re-freeze to capture a new field.
7. Compare Global FX convolution hall before and after. It is untouched.
8. Test 30-minute playback, monitoring CPU, audio glitches, memory and tail changes on your Windows system.

## Diagnostics and fallback
`window.DroneDreamReverbDiagnostics` in Edge/Chrome DevTools contains one entry per track: `{engine, detail}`. The UI subtitle also reports the selected track's engine. If worklet registration fails, the old four-comb algorithm remains audible and status shows FOUR-COMB FALLBACK. The status is **not** a sound-quality validation; verify audibly.

## Known limitations / audit caveats
- Source-based tests and synthetic audio-output tests do not verify Windows hardware performance or long-term freeze stability.
- FX Lab's previously identified persistent-output disconnection on overlapping reader recreation has **not** been changed; replacing it without an overlap-safe graph lifetime change could double outputs. Playback overlap and tail continuity require specific Windows UAT.
- Freeze is energy-bounded through guarded state writes; it is approximately sustained rather than proven mathematically indefinite. Repeat long-duration listening measurements on hardware.
- No new algorithms or parameters have been added to other five FX modules.
- Legacy tests contain historical unrelated failures; see STAB-01 baseline register.
