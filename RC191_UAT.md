# RC191 — mikroSEQ sound, mixer and layout redesign

Based on RC190. Original ZIP unchanged. Only the mikroSEQ module, generated standalone builds, test metadata and four new unit tests were modified; Drone Machine host, shared MIDI, tape, mixer and other FX code are byte-identical to RC190.

## Changes
- Three-row panel geometry, eight wavetable buttons, wider oscillator/gesture section, more compact adjacent ADSR panels, revised EQ, LFO, FX, and output sections. The two envelopes remain distinct neighbouring panels with their original displays and controls.
- Four source buttons control smoothed audio gains independently. TOGGLE off allows combinations; on selects the last active source exclusively. The selected source remains active when TOGGLE is disabled. Loading a patch with multiple enabled sources exits exclusive mode to preserve the intended patch. Source states are saved in the existing patch document; toggle mode is a session-only audition setting. Legacy defaults enable OSC1/2/noise and disable OSC3 unless the patch already specifies it. Noise still requires a nonzero fader. Sync and cross modulation follow the OSC1 gate; ring modulation follows both analogue source gates.
- Ageing strengthens physical voice calibration variation, flutter and high-frequency softening; Thickness increases stereo ensemble wet level and detuning. Thickness no longer leaks additional OSC2 level into a nominally zero-level mixer source. Existing patches with nonzero age/thickness will intentionally sound different.
- Final OUTPUT volume reuses existing master parameter, +4.35 dB small-signal gain (1.65x) and soft safety ceiling at high peaks. TONE uses complementary 650/1450 Hz shelves as on DM, with ±6 dB per shelf rather than the DM's wider range. Center is flat. DRIVE stays at its existing synthesis location. PAN is hidden and centered in the adapter; legacy patch field retained to permit loading old files. Existing user MIDI pan mappings cannot alter the audible pan on the synth; use track mixer instead.

## Verification
- Full Node unit suite 1,137 pass, 39 fail, 1,176 total. Four new tests pass, identical failure names to RC190. All RC190 clean hybrid mixer tests pass. New offline DSP tests cover source isolation, zero output with all sources off (also at full Thickness/ring/cross), output boost, tone sweep polarity, zero master, peak safety, age and stereo thickness effects.
- Isolated Chromium DOM checks at 1726×863 verified button combinations, toggle selection, wavetable selection, old-patch source defaults, LFO/output/FX controls within panel bounds. No uncaught page errors with localStorage shim. Navigation is blocked by environment policy, and IndexedDB is unavailable in isolated set_content; the screenshot suppresses the test-only storage warning. Normal application persistence, full host/audio routing and real-time AudioWorklet performance still need Windows UAT. Listening quality and suitability of ageing/thickness range are subjective and unverified.

## Suggested Windows UAT
1. Open Track 5 INST. Check layout in keyboard and SEQ16 views, and keyboard-hidden mode. Check patch selection and gesture windows.
2. Test the four source switches with TOGGLE off and on. Raise noise fader before auditioning noise. Load an original and hybrid patch and verify source states and buttons.
3. Compare Analog Age and Thickness at 0/50/100 with a held chord. Check that the RC190 hybrid blend remains clean with DRIVE zero.
4. Test Volume zero/mid/max, Tone left/center/right, DRIVE, and all filter and effect controls. Check output on Track 5 and tape capture. Reduce VOLUME on exceptionally hot patches as necessary.
5. Save/reload a patch/tape and check source states, tone, master, MIDI and gesture playback. Test CPU and audio stability on Windows.
