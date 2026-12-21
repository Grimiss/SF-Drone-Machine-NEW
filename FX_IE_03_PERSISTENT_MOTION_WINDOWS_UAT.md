# FX Lab v1.4 — FX-IE-03 Persistent Motion UAT

Baseline: FX-IE-02 Physical Interaction ZIP, SHA-256 `97fd008d7a9f67148df183fa50ff1ae81b8f3038a7dfc1ec9138d25386f35b68`.

## Scope
Five FX Lab Interactive Evolution Panels only. Multi-Delay, all six audio DSP effects, shared parallel routing, tape engine, test-tape autoload and all unrelated resources remain unchanged.

## Changes
- Three rotational mechanisms (Phase / Flange iris, three Chorus discs, two Tape Sat / Comp reels): release momentum remains constant instead of decaying under friction or being replaced by autonomous target angular velocity. Direction is preserved; continuing rotation is limited to the previously approved safe +/-6 rad/s range. EVOLUTION SPEED scales effective movement rate without modifying stored signed velocity.
- Two elastic mechanisms (Reverb orb, Tremolo waveform): continuous bounded 0 -> gesture displacement -> 0 oscillation. Release gesture velocity influences the oscillation frequency; oscillation amplitude does not decay. Frozen dragging can set the next LIVE excursion.
- FREEZE holds the present visual positions and processing without muting DSP, retaining momentum/oscillation state to be resumed on UNFREEZE.
- RESET (new button, each panel) stops movement, returns visual geometry to rest, leaves sound effect running and restores the currently saved/manual parameter baseline. New user gestures restart movement.
- Fresh shared-parallel effect MIX defaults are 100% for Phase / Flange, Reverb, Chorus, Tape Sat / Comp and Tremolo. Explicit saved MIX values (including 50%) are preserved.
- Evolution `stopped`, spring excursion and cycle/frequency persisted as optional additive fields. Older session state loads without error.

## Files changed
`fxlab-evolution-physics.js`, `fxlab-evolution.js`, `fxlab-evolution.css`, `fxlab-phase1.js`; existing tests: `tests/unit/fx-ie-01-evolution.test.js`, `tests/unit/fx-ie-02-physics.test.js` (updated only obsolete motion-condition expectations). New: `tests/unit/fx-ie-03-persistent-motion.test.js`.

## Testing
Full `node --test tests/unit/*.test.js`: 1,087 passed, 30 pre-existing failures, 0 newly observed failures (1,117 total). Six FX-IE-03 focused unit checks passed. ZIP integrity tested. No full-app Windows audio listening or tactile drag tests performed here.

## Windows test procedure
1. With a *new* session, inspect all five MIX values; expect 100%. Load a deliberately saved old session and confirm saved MIX values remain unchanged.
2. PHASE / FLANGE: spin clockwise and anticlockwise. Observe same direction and speed continuing until FREEZE or RESET. Freeze and manually adjust; UNFREEZE should resume.
3. CHORUS: spin each disc independently at different velocities/directions; check no unwanted linking. FREEZE / UNFREEZE / RESET.
4. TAPE SAT / COMP: spin each reel separately; confirm existing bounded DRIVE / COMP changes, no runaway loudness.
5. REVERB: stretch orb, release, observe a repeating excursion between original rest and the stretched position. FREEZE holds; RESET centres.
6. TREMOLO: pull waveform in each direction and release, listen to repeating oscillation, test FREEZE and RESET.
7. Save / reload frozen and reset states, close/reopen FX Lab and listen for clicks, parameter discontinuities or delay tail loss.
8. Confirm approved Multi-Delay physics/speed/audio and eight-track routing are unchanged.

## Limitations and pending validation
Physics is JavaScript control-rate rather than audio sample-accurate; high-frequency wheel motion can expose parameter-smoothing limitations. The audible sound and integrated layout are not approved without actual Windows listening. Older sessions retain explicitly saved MIX values below 100%, by design. The current persistent spring oscillator uses a symmetric return and repeat envelope rather than a full mass-and-spring solver, chosen to avoid endless acceleration and keep parameter motion bounded.
