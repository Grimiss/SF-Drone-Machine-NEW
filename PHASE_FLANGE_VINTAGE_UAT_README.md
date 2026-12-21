# GRIMISS Sound Factory — Vintage PHASE / FLANGE UAT

Source: Drone_Machine_6Delay_WetLevel_Hotfix_UAT.zip. Original source archive preserved separately.

## Changed files
- `fxlab-phase1.js`: only PHASE / FLANGE module DSP routing; asynchronous worklet loading and separate old-engine fallback.
- `fxlab-vintage-phase-flange-worklet.js`: new stereo AudioWorklet with two first-order allpass sections, fractional 1–13 ms flanger, controlled feedback, independent LFO per instance, log RATE 0.001–5 Hz, blended phase/flange paths.
- `tests/unit/vintage-phase-flange-worklet.test.js`: worklet DSP-focused tests.

No DEV window, six-ball GUI, visual redesign, or other effects changes.

## Audio design
- PHASE: two cascaded *first-order* allpass filters, per stereo channel; dry plus phase output produces the sweeping notch. Approximate 200–1600 Hz sweep and restrained feedback.
- FLANGE: circular fractional short-delay buffer, 1–13 ms, filtered feedback and fractional interpolation.
- RATE: logarithmic 0.001–5 Hz, audio-thread phase accumulator, no dependency on transport, tape speed, browser redraw or loops.
- BLEND: smoothed parallel crossfade between the two wet module outputs; existing MIX remains module-wide.
- Legacy fallback: if AudioWorklet cannot load, the previous phase/flange DSP path remains available. `window.DronePhaseFlangeDiagnostics[track]` reports `VINTAGE PHASE / FLANGE` or `LEGACY FALLBACK`.

## Test results
- 4/4 focused new DSP tests passed at 44.1/48 kHz (simulated processor).
- Full Node unit suite: 1007 pass / 30 existing failures / 1037 total. No newly failing tests versus prior checkpoint.
- Windows audible testing, browser worklet initialization, 30-minute stability and perceived vintage character NOT YET VERIFIED.
- Earlier intermittent all-track silence remains unresolved; this build does not claim to correct it.

## Windows listening checklist
1. Extract whole ZIP, launch existing Windows start batch (local HTTP server), open Sound Factory.
2. Start a recorded tape, select FX LAB on track 1; enable PHASE / FLANGE; use AUDITION or enable track FX LAB.
3. Check `window.DronePhaseFlangeDiagnostics` in browser developer console. The engine should read `VINTAGE PHASE / FLANGE`, not fallback.
4. Set BLEND 0, MIX 100; sweep RATE/DEPTH/FEEDBACK; check gentle phasing and absence of clicks.
5. Set BLEND 100, MIX 100; check flanging and metallic resonance at larger FEEDBACK.
6. Move BLEND slowly through 50%; test at RATE 0 and 100; very slow movement is not perceptible over a short listening interval.
7. Exercise all four tracks, tape speed/reverse/loop transitions, save/load, bypass, and FX LAB window dragging. Check other five modules and Global FX.
8. If all-track silence recurs, inspect AudioContext state and record console errors. Revert to last accepted ZIP for normal use.
