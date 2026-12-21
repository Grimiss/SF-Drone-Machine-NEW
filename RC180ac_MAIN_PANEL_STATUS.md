# SOUND FACTORY — RC180ac MAIN PANEL UI CHECKPOINT

**Baseline:** Sound_Factory_RC180ab.zip (preserved unchanged).  
**Result:** RC180ac (only the approved UI reorganisation).  
**Geometry:** 1672 × 941 fixed coordinates, verified with Chromium DOM rectangles under a synthetic, inline-loaded browser document (the browser environment blocks direct file/localhost navigation). Screenshots reflect real Chromium layout rendering with application JS and an in-memory `localStorage` stub; not Windows audio UAT.

## Changed files

- `index.html`: original hardware nodes relocated once, before normal JS bindings; Tape rebuilt in TYPE / CONDITION / CHARACTER order, AGE moved, new Machine Character global controls, dedicated SCRUB and MASTER sections, disabled Expansion Sim controls removed.
- `style.css`: fixed lower row, equal-height scope column, taller sidebar, compact Expansion reflow, safeguards for 4-TRACK/Expansion/Games views. No change to upper track or Track-O-View geometry.
- `fourtrack-wireframe.js`: AGE and two global Sim controls bound to RC180ab Machine Character state, removed obsolete Expansion Sim sync, Automatron eligibility/FX COUNT/AUX monitoring controls relocated to main panel using the existing state.
- `tests/unit/rc180ac-main-panel.test.js`: four focused regression tests.
- Seven older unit files: expectations updated only where obsolete RC180ab build labels, old Automatron Settings view and old lower-panel geometry would conflict with intentionally approved changes.
- `RC180ac_RENDER_CHECK.png` and `RC180ac_BROWSER_GEOMETRY.json`: browser verification artifacts.

## Old/new major-panel geometry (px)

| Panel | RC180ab | RC180ac |
|---|---|---|
| TAPE | (34, 634) 365×290 bottom 924 | (34, 634) 205×290 bottom 924 |
| AUTOMATRON | (405, 634) 241×290 bottom 924 | (409, 634) 325×290 bottom 924 |
| SCRUB | (652, 634) 278×290 bottom 924 | (739, 634) 110×290 bottom 924 |
| GLOBAL EFFECTS | (941, 512) 319×352 bottom 864 | (854, 634) 300×290 bottom 924 |
| SOUND FACTORY | (1552, 75) 96×789 bottom 864 | (1552, 75) 96×849 bottom 924 |
| MACHINE CHARACTER | New panel | (244, 634) 160×290 bottom 924 |
| MASTER | New panel | (1159, 634) 101×290 bottom 924 |

## Scope geometry (px)

| Scope | RC180ab | RC180ac |
|---|---|---|
| FILTOSCILL | 1270,75 · 275×267 · bottom 342 | 1270,75 · 275×278 · bottom 353 |
| DELOMETER | 1270,349 · 275×243 · bottom 592 | 1270,360 · 275×278 · bottom 638 |
| EFEXASCOPE | 1270,600 · 275×264 · bottom 864 | 1270,645 · 275×279 · bottom 924 |

The six lower panels, bottom scope, and Sound Factory sidebar all terminate at **Y=924**. All lower panels start Y=634 and are 290px high. The three scope panel heights are 278/278/279px (maximum difference 1px), separated by 7px/7px. The original track bank and Track-O-View remain X=14/Y=75/916×552 and X=439/Y=75/491×552. Track bank ends at Y=627; the new lower row starts Y=634 (7px gap).

## Behaviour and migration

- The original RC180ab processing order remains shared stereo mix → Tape Type → Tape Condition → Tape Character / AGE → one global stereo Mic Sim → one global stereo Speaker Sim → Global Effects → Master. No DSP architecture code was changed.
- AGE is one physical knob, moved from Tape UI into Machine Character, bound to the original AGE control state and processing. Global Mic Sim and Speaker Sim have their own 0–100 knobs and existing ON/OFF state; neither controls obsolete per-track processors.
- All four Expansion Mic/Speaker pairs (8 knobs and their ON/OFF controls) and obsolete labels/hit targets are removed. Expansion retains the four X-FADE groups and other functions.
- Automatron Settings inventory: Auto Mix LEVEL/PAN/AUX1/AUX2 eligibility × 4 tracks; Auto FX Tremolo/Delay/Reverb/Phaser/Width eligibility; FX COUNT choices 1/2/3/4/ALL; four LIVE AUX1/AUX2 readouts; FX status; explanatory AUX=0 rule; Auto Mix and Auto FX ON/OFF and LOW/MED/HIGH. These are retained on the main Automatron panel, with the existing handlers/state and no separate settings modal/button.
- The original Master Tone, Volume, stereo meter and Mute DOM nodes are moved into one dedicated Master panel; SCRUB and SCRUB SENS retain their old controls/handlers in a narrow section, with reduced visual Scrub knob size.
- The lower hardware is hidden whenever the running Drone Machine shows Expansion or Games, so the same engine persists without extra audio initialization.

## Verification

- Unit tests: **379 passed, 0 failed**, including 4 new focused UI/state tests (RC180ab baseline had 375).
- Chromium rendered the live JS/HTML/CSS successfully using an in-memory local-storage shim. Verified 0 page errors, 0 clipped visible input/knob/button hit targets in six lower panels, exact geometry, 16+5 eligibility switches, main-panel global Sim knob state mutation and toggles, FX COUNT state mutation, Expansion controls absent, X-FADE retained and all 4-TRACK ⇄ Expansion ⇄ Games view switches preserving Machine Character state.
- `npm run test:browser` was attempted but the installed Playwright executable reports `error: unknown command 'test'`; full existing Playwright suite could not be executed here. The custom Chromium render/interaction checks above were run independently.
- **NOT AUTOMATICALLY VERIFIED — MANUAL WINDOWS AUDIO TEST REQUIRED:** AGE, Mic/Speaker gain/stereo/neutral, AUX returns, effects and delay/reverb tails, Master, audio interface/recording, full performance and view-switch playback continuity.
- Existing limitations unchanged: four-track Bounce FX to Tape does not render processed PCM; full live/offline render parity is not established; standalone whole-Session restore has not been verified end-to-end. Save Tape ownership/format unchanged.

**No unrelated DSP processing or effects algorithms were changed.** Checkpoint ends here.
