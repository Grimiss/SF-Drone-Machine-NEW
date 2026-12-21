# GRIMISS Sound Factory — Chorus / Tape Sat-Comp / Tremolo + FX Tails UAT

Source checkpoint: Phaser Audibility Fix UAT. STAB-01 and the previous Phaser UAT ZIPs remain untouched.

## Changes

- CHORUS: CE-2-inspired stereo AudioWorklet with warm filtered fractional short delays, distinct one/two/three voice configurations, 0.001–5 Hz rate. Existing chorus remains initialization fallback. File: `fxlab-ce2-chorus-worklet.js`, integration in `fxlab-phase1.js`, module registration in `fxlab-phase1-ui.js` is not required.
- TAPE SATURATION is displayed as TAPE SAT / COMP. Preserved serialized module key. Added COMP control, default 0% for legacy sessions. New per-track nodes reuse `tape-dsp.js` formulation/transfer curve and Global Tape compressor parameter relationships; the existing Global DSP nodes and mappings remain untouched.
- TREMOLO: Independent per-track copy of Global Tremolo stereo sine LFO and drift modulation, with a separate 0.001–5 Hz FX Lab rate mapping, retaining SHAPE / STEREO / DEPTH / MIX.
- Tails: The FX Lab bypass gate stops new audio entering the effect chain but allows previously generated reverb/delay tails to decay. Individual effect OFF likewise blocks new input while preserving its last wet return. PAUSE/STOP connects the persistent FX Lab output to an independent track tail return feeding the Global rack, even after disposable playback source nodes stop. This tail return is audio-only and is not connected to recorded PCM.

## Known limits and tests

- Full Node suite: 1,015 passed, 30 historical failures; no additional failures. Three new targeted tail tests passed. No Windows hardware listening test has been performed here.
- The STOP/PAUSE tail return bypasses the normal live playback track meter and AUX sends while transport is stopped; the audio tail reaches the Global rack directly.
- When FREEZE is on, a reverb field intentionally may not decay until FREEZE is released.
- Previously identified overlapping playback-reader FX Lab output disconnection remains unresolved; this UAT is not a full correction of that issue or the intermittent all-track silence.
- Existing non-FX Lab audio, cassette geometry, approved media and Global FX implementation are unchanged.
- Per-track long-running tails, repeated STOP/PLAY transitions, bypass clicks and CPU load must be listened to and measured on Windows.

## Windows test

1. Extract the ZIP and run `START_DREAM_TEST.bat` from inside the application folder.
2. Use a recorded tape and enable FX LAB and DREAM REVERB (MIX high). Play sound to establish a tail, then PAUSE and STOP. The reverb should decay while the transport stops.
3. While playing, switch only REVERB OFF. The new dry signal should pass while the existing tail decays. Repeat by switching the whole FX LAB OFF.
4. Repeat with MULTI-DELAY at audible FEEDBACK. Listen for decay on stop/bypass; no sudden silence, uncontrolled bursts or duplicated echoes.
5. Check FREEZE remains latched until manually disabled, then naturally releases.
6. Test CHORUS 1/2/3 voices; TAPE SAT / COMP DRIVE/COMP and COMP=0 legacy settings; TREMOLO SHAPE/STEREO and slow RATE.
7. Repeat across four tracks, tape reverse, speed changes, effect reordering and an old saved tape. If any all-track silence occurs, capture browser console errors, exact effect settings and whether FX LAB OFF restores sound.

Rollback: retain the untouched `Drone_Machine_Phaser_Audibility_Fix_UAT.zip` and STAB-01 archive; unpack either into a separate fresh directory.
