# RC180g — Checkpoint 3A-2

Baseline: RC180f.

- One central `GameAuxCoordinator` owns temporary AUX1 (`block`) or AUX2 (`alien`) values. `mushroom` reserves neither.
- Captures four individual pre-game values once, prevents Auto Mix writes to the reserved bank, preserves other Auto Mix parameters.
- First MAGENTA destruction triggers one 2000 ms smooth ramp to `max(current, 50)` for each channel. Subsequent hits are ignored pending 3B.
- Game pause freezes opening movement; game resume continues remaining duration. Tape pause is independent.
- Game Over, menu, view exit and game switch start a 3000 ms return to the original four values; reservation remains until completion. Re-entry during restoration retains the original baseline and cancels obsolete ramp.
- Live DSP and knob readouts update from the same coordinator writes. Manual reserved AUX adjustments are rejected; unreserved controls remain editable.
- Main application and preferences persistence use one shared `persistedState()` snapshot substitution. Tape-library snapshot contains only tape data and never serializes AUX sends, so its schema is unchanged.
- No audio nodes, game physics, scope DSP, session fields or game artwork changed.

Verification: Node unit tests and JavaScript syntax checks. No interactive browser/audio listening verification. Session reload exercised via `SoundFactoryPreferences.initialiseState` with serialized session snapshot; tape-library snapshot checked structurally. User should test audible opening/restoration and rapid lifecycle transitions in browser.

Deferred: all MAGENTA scope modulation, stacking, Adventure Mode, and Checkpoint 3B.
