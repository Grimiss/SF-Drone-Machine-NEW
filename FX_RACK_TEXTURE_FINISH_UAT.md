# DM-1649 — FX rack texture finish (26 November 2026)
Rollback: Drone_Machine_DM1649_FX_Rack_Complete_Redesign_UAT.zip (unchanged).

## Implemented
- Fixed-size track rack without internal scrolling; responsive square CRT sizes and uniform XY keys/knob sizes per viewport. All 17 algorithms checked in isolated Chromium with the application stylesheet cascade and simulated state host; at 1920x1080, 1600x1000, 1366x768, 1280x720 and 1024x768 no panel overflow, clipped keys or action-row overlap observed. AUX editor fit checked at 1600x1000, 1366x768, 1280x720 and 1024x768. Windows DPI scaling and full host interaction not verified.
- Category-lit ON/INFINITE/FREEZE/RESET and selection keys. RESET illuminates only during activation.
- Delometer CONDITION knob selects NEW/OLD/DEGRADED and is eligible on X. Existing Delometer condition DSP retained; transitions use the existing smoothed controls and discrete waveshaper change.
- mikroSEQ Delay fixed stereo/free-time, old mode/sync/tempo/division values no longer applied. Dream Verb display name uses existing stable DREAM DATTORRO ID, reverb freeze fixed off; gesture freeze unchanged. Chorus VOICES eligible on X. Filtoscill ATTACK X/RELEASE Y; Link/Invert/Time/Sensitivity removed from editor and normalized effect state, fixed legacy defaults 55/50 for removed time/sensitivity; five models preserved.
- Morphoscope now uses independent stereo preallocated pitch-shifted/soft nonlinear harmonic and granular worklet, with independent SMOOTH damping, envelope, and parameter-transition behavior. New implementation is first-pass UAT, not a release-qualified DSP.
- Tape Synth Simulation uses TapeDSP normal formulation, machine saturation curve, existing recorded hiss asset and matching wow/flutter rates/depths. Since insert/live audio is not a playback source, wow/flutter is adapted to a modulated delay. Gain default 35 (unity), remaining character amounts 0. Tape simulation can increase level considerably at strong saturation; listen at reduced volume for initial testing.
- Lo-Fi reuses the machine AGE EQ/noise asset and TrackCharacterDSP mic/speaker graphs, plus a continuous bit-depth/sample-rate reduction worklet. All character controls default 0.
- AUX editors now use the same exclusive axis assignment buttons, knob layouts and NONE; main AUX display and soften/speed slider positions preserved. AUX MIX acts as wet return gain, default 100, not a dry/wet blend; original wet-only routing retained. Older AUX axes are mapped to the new fixed groups where possible. The catalog simplification intentionally supersedes legacy settings for the removed controls. No Save Tape/Load Tape implementation edits; full round trip not run.

## Tests actually performed
- Node syntax checks for all modified JS.
- Full unit suite: 1,120 passed, 39 failed. The 39 failure names match the preceding rollback suite. Three historical specification test files updated for approved changes (17 algorithms, stepped condition, new AUX assignments, implemented Morphoscope). Five new tests covering stereo delay/removed controls, discrete tape condition modulation, AUX state/MIX, Morphoscope and bitcrusher numerical behavior all pass.
- Tape simulation native Chromium OfflineAudioContext synthetic stereo tone, with synthetic noise asset: default left RMS 0.28284, bypass RMS 0.28284, changed RMS 0.68108, peak 0.85981, AUX zero mix and AUX bypass RMS 0. New worklet numerical tests ran in a VM, not actual Windows realtime audio.
- Isolated Chromium component checks described above; screenshots are from actual components with simulated host/audio state. No page JS errors in the harness.

## Outstanding
Windows UAT, actual worklet startup in Windows, real audio listening and subjective tuning, simultaneous 24-insert/2-AUX realtime CPU stress, full Save Tape/Load Tape round trip, and extreme DPI/small display combinations. The worklet failure path preserves insert dry signal and silences unavailable AUX processing. The 39 historical test failures are not repaired in this milestone.
