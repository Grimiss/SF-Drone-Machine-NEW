# FX Lab v1.4 Shared Parallel — MD-01 Multi-Delay finalisation (Windows UAT)

Source/rollback: `Drone_Machine_v1_4_Stage1_Tracks_1_4_Recovery_UAT.zip`.
SHA-256: `59c1af5ed6012dfacab9ff9812d0d2d8f2001174aaeb0469e423b2ec9bb62e2f`.
An untouched rollback is retained separately as `Sound_Factory_MD01_V14_Stage1_Rollback.zip`.

## Scope
- Multi-Delay is enabled by default for newly initialised shared FX sessions, TIME 50%, SPREAD 100%, MIX 100%, ball speed 50% (the existing 1x mapping). LIVE startup now uses the pre-existing six directional velocity seed values instead of erroneously forcing all six seeds to zero. Explicitly saved settings take precedence.
- Remove MULTI-DELAY AUDITION only; AUDITION on other effects remains. Remove CHAOS from the six-ball module. Shared 8-channel route LED matrix and RETURN level untouched.
- Frozen physics continues driving live PAN and FEEDBACK from manually placed balls. A drag in the frozen state does not impart velocity or move any unselected balls. Unfreeze resumes the preserved pre-freeze velocities at the selected positions; collision resolution occurs on the first live step.
- Four equal-width horizontal controls: BALL SPEED / TIME / SPREAD / MIX; labels on left, percentage values on right. Speed's existing 0.02x–4x two-segment mapping remains unchanged; display is percent only.
- No delay algorithm, routing, return bus, FX parameters mapping or non-Multi-Delay effects changed.

## Modified files
- `fxlab-phase1.js` — initial-only Multi-Delay defaults and six velocity seeds (no delay DSP changes).
- `fxlab-phase1-ui.js` — remove Multi-Delay AUDITION, retain per-effect routes/RETURN, add class to align existing sliders.
- `fxlab-tap-editor.js` — remove CHAOS; allow frozen ball dragging without changing saved velocities; percentage speed readout.
- `fxlab-tap-editor.css` — shared 3-column control grid and spacing in Multi-Delay only.
- Existing tests `tests/unit/fxlab-v12.test.js`, `tests/unit/multidelay-six-independent.test.js`, `tests/unit/fxlab-v13b-tap-editor.test.js` — update superseded expectations for approved new session defaults / removed CHAOS.
- New `tests/unit/md01-multidelay-finalisation.test.js` — default and saved settings; freezes; layout and routing assertions.

## Tests
- Baseline 1,055 passed, 30 historical failures, 1,085 total.
- MD-01 1,059 passed, same 30 historical failures, 1,089 total; 0 new failures.
- JS syntax checks pass.
- Complete-app browser loading blocked by the execution environment (`ERR_BLOCKED_BY_ADMINISTRATOR` on file://). An isolated Chromium DOM/physics fixture was run successfully: six balls visible, frozen positions stationary, frozen dragging moves only the selected ball, all velocities preserved, unfreeze resumes physics, speed readout displays percent; no JavaScript page errors. This is not full-application or Windows audio acceptance.
- ZIP integrity checked after packaging.

## Windows checklist
1. Open FX Lab; MULTI-DELAY ON with six moving balls, AUDITION and CHAOS absent in Multi-Delay only.
2. Check TIME 50%, SPREAD 100%, MIX 100%, BALL SPEED 50%. All sliders same width with the same X positions and percentage readouts.
3. Set shared eight track LEDs and RETURN, confirm they remain effective.
4. FREEZE; select each ball and drag to a different position. Verify untouched balls do not move, released balls stay put, and PAN/FEEDBACK changes remain audible.
5. UNFREEZE and verify movement resumes from manually placed positions, preserving their trajectories. Repeat several times, including overlapped balls.
6. Verify live audio and delay tails continue through Freeze, Unfreeze and Multi-Delay ON/OFF; listen for glitches or runaway feedback.
7. Save a frozen custom layout and reload; verify ball positions, velocities, speed, ON/OFF, ROUTING, RETURN and parameters. Test an older tape preset to verify explicit stored settings are unchanged.
8. Check all five other effects and tape transport / Global FX for regressions.

Stop after MD-01; further effects and styling require user approval.
