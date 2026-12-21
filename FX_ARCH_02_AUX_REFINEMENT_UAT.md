# FX-ARCH-02 — AUX and Global FX refinement UAT

Rollback: Drone_Machine_FX_ARCH_02_Refinement_UAT.zip (unmodified).

## Changes
- AUX1 and AUX2 have independent left-hand vertical SOFTEN controls (default 40%, persisted per bus, survives algorithm changes). This adds a 0–2.5 second gesture parameter response time constant, not audio damping or a change in reel speed. Existing processor-specific smoothing is retained. Manual parameter changes still act directly.
- Existing Global FX Scope SOFTEN control moved to the left; original global smoothing behaviour retained. Its scope width and button positions adjusted within the existing panel.
- AUX artwork uses eight nominal bottom-to-top layers, Track 1 through Track 8, with the existing RGBY track palette repeated for Tracks 5–8. Zero sends are faint grey. Thickness and brightness increase with configured send level; the reel continues deforming the individual algorithm motif. The visual is a configured send display, not a meter of actual post-mute audio signal. Empty effects remain blank. Individual track scopes remain unchanged.
- AUX EDIT windows contain eight individual track send sliders. They read and write the existing upper osc/modo and lower aux1/aux2 state, using the existing send-gain paths, automation/game protections and knob updates. No duplicate audio routing or send values. Track FX rack windows do not contain these sliders.

## Verification
- Syntax checks: four changed JavaScript files pass.
- Targeted tests: 12 passed, 0 failed (3 new tests).
- Full unit suite: 1140 total, 1103 passed, 37 failed. Compared names against previous checkpoint: same 37 failures, no test removals/suppressions. Prior total: 1137, 1100 passes, 37 failures.
- Browser navigation blocked by environment (ERR_BLOCKED_BY_ADMINISTRATOR). No live browser screenshots or real-time audio claims. Windows UAT must verify panel fit, slider thumb interaction and scroll, main knob/editor synchronization, visual layers for all effects, smoothing audibility and graphics performance.

## Source files
fourtrack-wireframe.js, fx-inserts-stage1.js, fx-inserts-stage1-ui.js, fx-scope-art.js, fx-inserts-stage1.css, tests/unit/fx-arch02.test.js, tests/unit/fx-scope-art.test.js.
