# GRIMISS Drone Machine v1.4 Phase 1 — Brighter Comet Trail Integration Candidate

This package is the last STAB-02 / v1.3b working source with a **targeted Multi-Delay visual refinement**. It is **NOT** the finished v1.4 eight-channel mixer or shared parallel FX routing conversion.

## Modified files
- `fxlab-tap-editor.js`: replaced 144 per-ball SVG line elements with one transparent Canvas. Each ball receives a three-layer, 36-sample trailing path (18px-ish broad soft halo, 10px coloured body, 4.8px bright core near head; smooth age taper and individual colour). Motionless segments are skipped. Render work runs only while the panel is visible.
- `fxlab-tap-editor.css`: removed the per-line CSS drop-shadow rule; layout, balls and controls remain unchanged.
- `tests/unit/fxlab-slow-comet-refinement.test.js`: updated visualization assertions for the Canvas renderer while retaining speed/persistence tests.

## Protected
- BALL SPEED 0.02x..4x with existing slider mapping.
- Physics, collisions, throws, CHAOS, FREEZE, velocity and pan/feedback mappings.
- All six delay DSP processors, all other DSP/FX, cassette, transport and saved state.
- STAB-02 candidate background transport fixes.

## Tests
- Focused test: 3 passed, 0 failed.
- Full `npm run test:unit`: 1045 passed, 30 pre-existing failed, 1075 total.
- `node --check fxlab-tap-editor.js`: passed.
- Audio and Windows Chrome/Edge user acceptance: not performed in this environment.

## v1.4 phase 1 limitation
Eight-channel mixer, one shared parallel FX Lab, all 48 per-effect routing switches, and migration of earlier per-track FX sessions are **not implemented in this package**. This visual patch is ready to integrate into that larger architecture without touching its FX signal routing.

## Windows checklist
1. Open FX Lab, activate MULTI-DELAY, throw balls and enable CHAOS.
2. Verify fuller individual-colour comet trails and smooth taper even at 0.02x.
3. Test FREEZE/unfreeze, wall and ball collisions, PAN/FEEDBACK, TIME/SPREAD/MIX.
4. Confirm STOP, PAUSE and PLAY still respond after background-tab use.
