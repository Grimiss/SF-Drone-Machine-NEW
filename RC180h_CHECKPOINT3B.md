# RC180h — Checkpoint 3B, MAGENTA scope integration

Baseline: RC180g. No Adventure Mode changes.

## Changes
- `game-scope-coordinator.js` (new): ephemeral one-event-per-scope coordinator for game activation, pause, replacement, cancellation and staggered filter / head-modulation envelopes. Does not alter saved scope configuration.
- `fourtrack-wireframe.js`: validates current game and first-hit AUX gating; feeds transient filter-offsets to existing FILTOSCILL DSP, transient delay head and modulation offsets to existing AUX2 DSP, preserves recorded HEAD PERF settings during playback; routes EFFEXASCOPE flights with temporary Global Effects save baselines, owner priorities and manual overrides. Preserves main AUX coordinator and existing tape-library schema.
- `efexascope-engine.js`: game-owned transient trajectory and per-flight durations, without changing saved path, enabled state or scope mode; one flight at a time.
- `drone-games.js`: consistent P-key lifecycle notification; non-MAGENTA EFF special triggers do not restart active flights.
- `index.html`: added new coordinator script and build label.
- Tests: targeted game-scope, EFF flight, and snapshot/save-reload tests; updated historical build-label assertion.

## Tests
- Node unit regression suite: 240/240 passing.
- Syntax checks on modified JavaScript: passed.
- No browser GUI or WebAudio playback was tested. Manual checks are essential: visible scope changes, audible sweeps/delay movement/tails, P pause, saved/random EFF flights, effects handoff, rapid switching and actual browser reload.

## Limitations
- FILTOSCILL uses a temporary DSP-performance offset instead of permanently writing a `gestures` performance trace; scope canvas is not redesigned.
- DELOMETER controls display the saved base values while game offsets affect DSP; source settings remain intact.
- Game-generated random flight varies the trajectory and phase durations; no new preset or persistent field is created.
