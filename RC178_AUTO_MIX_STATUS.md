# SOUND FACTORY — RC178
## Mature Auto Mix + Automation Eligibility / User Override

Base: RC177a. Donor: D84M mature AutomationManager.

### Changed or added
- `auto-mix-engine.js` — new standalone tick-driven Auto Mix decision/control engine (adapts donor pattern mathematics; no audio graph replacement)
- `fourtrack-wireframe.js` — current track gain, pan and AUX gain integration, manual overrides, Expansion settings, and Auto FX UI settings
- `auto-fx-engine.js` — FX COUNT 1/2/3/4/ALL; independent Auto FX eligibility; ongoing event respects exclusion; previous-selection weighting preserved; existing evolution targets not rebalanced
- `index.html` — Auto Mix RATE and removal of obsolete Character Auto control; Auto Mix script included
- `style.css` — local Expansion Automation Settings layout and mix-rate buttons
- `user-preferences.js` — eligibility persisted in user preferences, not runtime override data
- `tests/unit/rc178-auto-mix.test.js` — nine focused tests

### Mature behaviour adapted
- Donor's long-form modes: Sparse ~18%, Intense ~16%, Redistribution ~22%, Featured Track ~16%, Ebb ~14%, Free Drift ~14%.
- Independent Pan drift, home-state revisit every 15–20 minutes, and separate evolution phases (Focus 60–125 s, Relax 80–155 s, Sleep 105–190 s), with initial phase 65–105 s.
- Per-parameter event cadence based on donor 16–32 s / FRS rate. RC178 Auto Mix LOW/MED/HIGH scales that frequency by 0.65 / 1 / 1.35, a conservative adaptation to current performance controls; these rate multipliers are *new*.
- Level and Pan target decisions are adapted from mature donor, scaled to current Level 0–100 and Pan -100 to +100.

### AUX adaptation (new)
- Independent slow AUX1/AUX2 evolving send values; each has its own phase target and 18–43 s eased move, not coupled to track Level or Pan.
- Eight zero sends are independently excluded, irrespective of Automation Settings. User can raise them from zero to re-qualify if its eligibility switch is ON.
- Does not automate Oscillifilter/Delometer processing parameters.

### Override and eligibility
- All 16 track parameters plus five Global Effects eligible by default; persistent Expansion Module hardware settings page.
- Manual touch overrides one parameter only. It immediately cancels that parameter's current movement, retains the user's value, and starts a fresh normal 16–32-second interval (scaled by rate/FRS) before resuming. This is a new timer-driven adaptation based on donor's `manualIntervention` semantics. Future phases start from the new user value.
- Current global-effect override remains per parameter, independent of Efexascope's whole-system suspension. Auto FX now honours eligibility switches.
- FX COUNT modes 1/2/3/4/ALL; RND removed. If fewer enabled+eligible effects are available, selection uses the available pool only. No Global Intensity or Global Speed Override automation.
- Auto FX inherited target-generation/downward tendency unchanged.
- Character Auto removed from the Main Auto Mix panel and not restored to engine.
- Semantic `gameEvent(color)` maps red/green/blue/yellow to 4 tracks for future RC179 without implementing Games.

### Preferences / sessions
- Eligibility switches are included in saved user preferences. Existing stored application/session state includes eligibility as JSON. Runtime overrides/timers/trajectories are excluded from preferences.
- Exact restoration of an Auto Mix move mid-envelope is not implemented; the new Auto Mix runtime rebuilds timing after initialization.

### Tests
- 164/164 unit tests passed, including nine new tests.
- JS syntax checks passed.
- Browser suite unavailable: `playwright test` reports `unknown command 'test'` in current environment.
- NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED for musical evolution, AUX send behaviour, pan motion, interaction of Auto Mix and Auto FX, manual override recovery, and clean effect tails.
- MANUAL VISUAL TEST REQUIRED for Automation Settings page, 4x4 matrix, compact automation panels, and fixed layout.

### Out of scope
No Games implementation; no Oscillifilter Auto, Delometer Auto or Character Auto; no DSP/audio node replacement, no change to tape clock or original geometry. RC179 not started.
