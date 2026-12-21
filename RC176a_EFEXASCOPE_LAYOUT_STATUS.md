# SOUND FACTORY RC176a — Efexascope layout / RGBY satellites

## Scope
Focused follow-up to RC176. No donor re-port, no Auto FX, Auto Mix or Games. Current DSP, flight engine, tape clock, AUX processors and effects routing unchanged.

## Changed files
- `index.html`: visible build number RC176a.
- `style.css`: exclusive full-height Efexascope expansion inside fixed modulation column (left 1270px, top 75px, 275x789px). Controls top, large CRT below; Oscillifilter/Delometer UI hidden while expanded, no removal/reinitialisation.
- `fourtrack-wireframe.js`: exclusive expand/hide class switching; resets siblings' expanded *UI* state without touching engine/state; visually reactive RGBY satellites in the existing scope draw loop.
- `tests/unit/rc176a-ui-isolation.test.js`: three new integration guards.

## Visual satellite algorithm
Each colour corresponds to an existing track. PAN loosely biases the resting x coordinate. Actual `meterDisplay[i]` controls glow and visibility, not fader level. The current Efexascope XY displacement/velocity drive slightly different per-track spring targets. Damped, bounded velocities/positions smooth the motion. Only canvas commands are emitted: no writes to audio state, pan, level, Global Effects, special-event engine or tracks.

## Protection / known verification limits
- Oscillifilter and Delometer DOM stay mounted; their DSP and internal state are not reset by expansion.
- Flight lifecycle and Phaser mapping remain unchanged from RC176.
- Existing unit tests + focused tests: **145 passed**.
- `node --check` of current project JS: passed for main module and Efexascope engine.
- Browser suite unavailable here: Playwright command reports `unknown command 'test'`.
- **MANUAL VISUAL TEST REQUIRED:** expanded geometry/fit, scope clarity, dot movements, compact restore, switching expanded unit modes.
- **MANUAL AUDIO TEST REQUIRED:** unchanged audio graph, persistent tails, AUX audio and recording.
