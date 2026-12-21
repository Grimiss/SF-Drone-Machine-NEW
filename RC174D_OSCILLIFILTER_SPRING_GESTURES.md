# RC174d — Oscillifilter Interactive Spring / Gesture Performance

## Starting point
Built from RC174c, preserving the repaired right-column/sidebar containment. The attached prompt labels this refinement RC174c, but that version number is already occupied by the successful layout-regression repair, so this build is RC174d.

## Previous gesture behaviour
RC174b/c selected one nearest active trace at pointer-down and manipulated that single trace for the whole drag. It therefore behaved like a hidden four-zone/nearest-line controller rather than four independent spring-loaded strings.

## New intersection algorithm
- Pointer input is sampled as consecutive motion segments.
- Every segment is tested against every genuinely active trace.
- Trace collision uses the trace's current displaced visual position, not only its resting line.
- A 7 px hit tolerance is used.
- Segment-vs-line testing means fast gestures cannot skip a trace merely because no pointer event landed directly on it.
- One gesture may strike 1, 2, 3 or all 4 traces sequentially as it crosses them.

## Impulse
Each crossing receives its own signed impulse based on:
- movement direction;
- segment displacement;
- local crossing velocity;
- Sensitivity.

Fast flicks therefore carry materially more energy than slow drags of similar direction. Extreme impulses are clamped.

## Independent spring state
Each track has independent runtime state:
- displacement;
- velocity;
- pending impulse/Attack uptake;
- momentum/inertia timer;
- spring return.

Re-striking a moving trace adds a new impulse to its existing state and never resets the other traces.

## ATTACK / TIME / RELEASE / SENSITIVITY
- ATTACK controls how quickly the pending impulse is transferred into movement.
- TIME controls how long the low-damping momentum phase lasts.
- RELEASE controls spring-back strength/time after momentum subsides.
- SENSITIVITY scales displacement/velocity energy.

The simulation is elapsed-time based with a capped time step for frame-rate safety.

## Base controls
FILTER and RESONANCE remain stored/resting values and their slider thumbs are not moved by gestures.
Effective cutoff = base FILTER + temporary per-track displacement.
With LINK off, base RESONANCE is unchanged by performance.
With LINK on, the same lane receives temporary resonance movement.
With LINK + INVERT, that temporary resonance relationship reverses.
INVERT alone has no DSP effect.

FILTER BLEND and selected model remain stable during gestures.

## Visual / DSP synchronization
The same normalized per-track displacement drives:
- the visible coloured trace position;
- that lane's effective cutoff;
- linked temporary resonance when enabled.

Real AUX audio activity and gesture displacement remain separate: touching the surface does not fabricate signal amplitude or activate a silent trace.

## Protected architecture
- AUX1 send/return graph unchanged.
- Four filter lanes unchanged.
- Filter algorithms/models unchanged.
- RC174c repaired right-column geometry unchanged.
- OPEN/HIDE layout unchanged.
- No pitch functionality restored.
- No performance recording added.
- Transport/recording/SOS/Fixed/Polyloop/FRS/Speed/Scrub/DSP outside Oscillifilter unchanged.

## Manual verification
NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:
- gentle/fast flicks on each coloured trace;
- red+green, blue+yellow and green+blue sweeps;
- full top→bottom and bottom→top sweeps;
- repeated strikes on a returning trace;
- independent return while striking another trace;
- low/high Sensitivity;
- short/long Attack, Time and Release;
- LINK / LINK+INVERT;
- all four filter models;
- expanded/compact Oscillifilter during an active return.
