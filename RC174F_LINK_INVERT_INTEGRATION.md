# RC174f — Oscillifilter LINK / INVERT Manual + Gesture Integration

## Versioning
The supplied brief calls this RC174d, but RC174d and RC174e are already occupied by the 1D and 2D spring-performance checkpoints. This repair is therefore RC174f and is built from the current successful RC174e.

## Root cause
During the recent Oscillifilter refactor, the manual FILTER/RESONANCE input handler was simplified to:
`state.oscillifilter[key] = value`.

LINK and INVERT state still existed and gesture DSP still referenced them, but the mature/manual bidirectional partner-update path had been removed. As a result:
- LINK/INVERT buttons could toggle state;
- gesture resonance linking partly worked;
- manual FILTER and RESONANCE controls no longer drove each other.

The RC174e gesture path also scaled the already-Sensitivity-processed Y performance state by Sensitivity a second time when deriving linked resonance. That has been corrected.

## Authoritative state
One `state.oscillifilter.link` value is used by manual control and gesture DSP.
One `state.oscillifilter.invert` value is used by manual control and gesture DSP.

## Manual LINK
A pure `manualLinkedPair()` helper performs one authoritative calculation per physical input event.

LINK OFF:
- FILTER changes only FILTER;
- RESONANCE changes only RESONANCE.

LINK ON:
- moving FILTER applies the same normalized delta to RESONANCE;
- moving RESONANCE applies the same normalized delta to FILTER.

LINK + INVERT:
- the linked partner receives the opposite normalized delta.

This preserves the existing starting offset. Example: 35/70 linked, FILTER 35→45 produces RESONANCE 70→80, not 45.

## No activation jump
Toggling LINK or INVERT changes only the relationship state. It does not rewrite FILTER or RESONANCE. Their current values remain the base values until the next manual movement.

## Recursion prevention
Partner sliders are updated by assigning `.value` after one manual-link calculation. Programmatic `.value` changes do not dispatch the input handler, so FILTER↔RESONANCE cannot recursively call each other.

## Bounds
Both partner and manipulated values are clamped to 0..100. Reaching the partner boundary does not block continued movement of the directly manipulated control.

## Gesture LINK
RC174e's authoritative per-track 2D performance state is preserved:
- X = temporary wet-return stereo movement;
- Y = temporary cutoff movement.

With LINK OFF, Y does not move resonance.
With LINK ON, the same Y state produces a same-direction temporary resonance offset.
With LINK + INVERT, the same Y state produces the opposite temporary resonance offset.

No second resonance envelope/physics engine is created. Attack, Time, Release and Sensitivity continue to govern the existing Y spring state.

## Sensitivity
Sensitivity is applied in the RC174e gesture/impulse engine. Linked resonance now reads the resulting Y state directly and does not apply Sensitivity again.

## Base controls
Manual linked movements update/persist the actual base FILTER and RESONANCE values and visibly update both controls.
Gesture movement never rewrites or animates those base sliders; it springs back to the latest manually established base settings.

## Protected systems
No changes to:
- 2D intersection/velocity/flick physics;
- X-axis wet stereo movement;
- AUX1 graph/four lanes/shared return;
- filter models/Blend;
- right-column layout or OPEN/HIDE behavior;
- transport, recording/SOS, Fixed/Polyloop, REV, FRS, Speed Mod, Scrub;
- Mic/Speaker, Tape DSP, Global Effects, Master, tape mechanism;
- pitch functionality (still excluded).

## Manual checks still required
NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO/UI TEST REQUIRED:
- LINK off: FILTER/RESONANCE independent;
- LINK on: drag either control and verify same-direction partner movement;
- LINK+INVERT: verify opposite partner movement;
- toggle LINK/INVERT at mismatched values and verify no jump;
- gesture LINK off/on/invert with real audio;
- horizontal-only and diagonal gestures;
- all four filter models and high-resonance CLIP safety.
