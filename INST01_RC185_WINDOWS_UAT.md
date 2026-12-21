# DM-1649 — INST-01 / RC185 experimental Windows UAT

## Scope
Built from the unmodified RC184 source archive. RC184 remains the rollback version.
Tracks 5–8 now provide NONE, MONO 1–4 and STEREO 1+2 / 3+4 hardware sources. The original test oscillators and test toggles are removed. Hardware input uses the existing getUserMedia stream / channel splitter; unsupported hardware channels are reported instead of silently substituting another channel. Select the audio interface as the browser/system default input and grant audio permission. Use headphones or safe hardware gain to avoid external microphone feedback.

Track 5 alone also offers mikroSEQ and INST. The original instrument source and build tools are in `instruments/mikroseq/`; the host integration is in `mikroseq-host.js`. The hosted editor is a single same-origin iframe, with the parent AudioContext and a dedicated output gain. Closing the editor hides it without destroying the engine. Changing back to hardware stops and detaches the instrument processor while retaining editable state. Instrument audio device controls are disabled in the hosted version because hardware input/output belongs to the host. The module retains standalone operation when run outside the host.

## Routing
External audio or mikroSEQ → live track input → EQ/filter → individual insert rack → recording tap → pan / fader / mute/solo → existing shared AUX / global output. TRACK 5 is an additional recording input on tape tracks 1–4. Its tap is after individual FX, before pan, fader, shared AUX/global effects. Existing PCM writer and transport semantics are retained. The tape recording path does not monitor an additional copy of the input. The internal recording source also works with Track 5 hardware audio. Track 8 uses the common StereoPanner instead of its old dedicated test-source balance path.

The internal clock exposes a host tempo, audio-context time, beat/bar position and transport events. mikroSEQ retains its original audio-frame-based scheduler. This is a single-instrument clock foundation; phase alignment of multiple future instruments and external MIDI clock are not implemented or verified. The tape loops remain free running.

Portable and local tape snapshots include instrument patch/sequence data and the internal source flag. On tape load the live source assignments are restored but audio is not automatically activated; use ENABLE, or INST on Track 5, to activate the selected source. This avoids unexpected microphone monitoring and instrument playback. The existing tape format stays version 1 with optional new fields.

The FX-SCOPE title is centered over its 184px display and active selector lettering is bold dark green.

## Verification performed
- Rebuilt original instrument HTML from modular source; generated JavaScript syntax validation passed.
- Node syntax checks passed for changed host, mixer and track UI scripts.
- Full RC184 regression baseline: 1,121 pass / 39 fail (1,160).
- RC185 original-suite regression: 1,121 pass / 39 fail (1,160). Same failing test names. One old placeholder-specific assertion was replaced with a test for the new real input labels. Script insertion order was corrected to preserve the established loading contract.
- Isolated Chromium instrument harness: shared AudioContext output, two live synth notes yielding nonzero audio, tempo 100→123→100 with patch restore, processor suspension without closing host context, reactivation. No JavaScript errors. This harness exercised the original ScriptProcessor fallback in an insecure about:blank test context; the normal localhost AudioWorklet path was not verified in the full app.
- Full application browser navigation was blocked by ERR_BLOCKED_BY_ADMINISTRATOR in the build environment. Actual audio interface channel availability, full in-app editor rendering, real-time recording onto all four tapes, Windows MIDI, audio timing/latency, CPU load, and full .dmtape save/load remain Windows UAT requirements. Do not treat RC185 as production ready.

## Windows UAT order
1. Extract the ZIP into a new folder; retain RC184 separately. Start with START_DRONE_MACHINE.bat.
2. Verify lower tracks are silent on NONE, with no test generators. Check the six hardware options on all four tracks. Only Track 5 should offer mikroSEQ.
3. Connect your audio interface; select MONO 1 on Track 6 and verify the meter and fader. Try each available mono/stereo pair on Tracks 6–8. Verify unavailable channels display an error and do not silently substitute channels. Verify pan, mute, solo, EQ, filter, inserts and AUX.
4. Select mikroSEQ on Track 5. Press INST, play notes, run a sequence, close and reopen the editor. Verify audio continues with the editor closed; verify changing source to hardware stops the instrument and reselecting it restores settings. Verify no other track offers the instrument.
5. On tape Track 1 cycle SELECT until INPUT: TRACK 5. Arm it; record with the existing transport. Stop and play the recording. Change the synth patch and repeat on Tracks 2–4; the earlier loops must remain unchanged. Verify no second live monitor signal, no master-mix feedback, no shared AUX/Global effects printed. Check pre-fader capture and independent record-level controls.
6. Try fixed Working Loop, Polyloop, One-Pass and applicable SOS/trim/half-speed behavior. Compare against RC184 for existing tape recording modes. Verify stereo and source levels. Check no glitches or excessive CPU with all tracks and several FX active.
7. Save a .dmtape, switch source/patch, reopen tape; verify PCM audio and instrument patch/sequence restore. Live source assignments are restored inactive until ENABLE/INST. Load an older RC184 tape and confirm it remains compatible.
8. Verify FX-SCOPE title centering and bold active dark-green lettering, with inactive labels unchanged.
9. If anything is wrong, report the exact step, input/track, behavior and any browser console error. Roll back to RC184 if needed.
