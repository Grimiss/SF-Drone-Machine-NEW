# Oscillatron OSC-1000 --- Current Functional Specification

## Status

Near wireframe/functionality lock. Existing tested implementation should
be preserved except for explicit items below.

## Existing intended features

-   Large oscilloscope performance surface.
-   Modulation destinations: Tremolo, Delay, Reverb, Phaser, Width.
-   Per-destination ON and DEPTH.
-   Wave Attack / Time / Release.
-   Scope Sensitivity, Scope Blend, Wave Size, Wave Granularity.
-   Filter models: SCAN / VECTOR / CLIP / SWEEP.
-   Filter ON/OFF and non-destructive Filter Blend.
-   Keyboard pitch control, HOLD, POLY3, SLIDE, ±1 octave, Glide.
-   ORIGINAL / PITCHED blend.
-   TAPE / HARMONIC pitch modes.
-   Tape/reel animation linked to loop phase.
-   Blue splice travels as part of the tape path/loop phase, not as a
    static perpendicular playhead marker.

## Required performance-recording change

Replace the single module-wide performance recording concept with THREE
INDEPENDENT NON-DESTRUCTIVE PERFORMANCE LANES:

1.  `SCOPE PERFORMANCE`
2.  `FILTER PERFORMANCE`
3.  `PITCH PERFORMANCE`

Each lane must: - have its own record/save performance state, - retain
its captured automation independently, - have its own CLEAR operation, -
be replaceable/clearable without modifying the other two lanes, -
preserve appropriate independent undo semantics, - combine during
playback so the three saved performances can run together.

Scope performance captures scope gesture/modulation performance. Filter
performance captures filter cutoff/resonance/model/blend and relevant
filter performance controls. Pitch performance captures keyboard/pitch
performance and relevant pitch-performance controls.

Do not implement one global CLEAR that destroys all three unless a
future explicit `CLEAR ALL` is specified.

Exact final cosmetic layout/labels may remain wireframe-level, but the
independent data/state model must be correct.

## Final lock checks

-   Scope movement must be true bipolar modulation around the current
    shared-SF-rack baseline, not "movement in every direction increases
    the effect".
-   Recheck HOLD and POLY3 latching.
-   Recheck scope/tape splice synchronisation.
-   Recheck CLIP level against the other filter models.
-   Tablet-feel pass: sensitivity, spring/inertia, blend and scope
    interaction.
-   Pitch harmony may remain slightly imperfect; do not overwork it
    unless a material regression is found.
