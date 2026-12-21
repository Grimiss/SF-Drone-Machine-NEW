# Sound Factory RC177a — Auto FX audit and automation panel

## Files changed
- `index.html`: moved the *existing* Auto Mix controls from the sidebar into the new lower AUTO MIX panel; added the AUTO FX mount panel; updated build label.
- `style.css`: local layout override for shorter Global Effects faders and two side-by-side automation panels within the unchanged fixed Global Effects rectangle.
- `fourtrack-wireframe.js`: rehomed the existing Auto FX controls in the new AUTO FX mount. Their events and state remain unchanged.
- `tests/unit/rc177a-auto-fx-audit.test.js`: deterministic target-generation and NUMBER/UI-ownership tests.

## Auto FX downward-bias audit
The donor `src/automation/AutoFxManager.js` and current `auto-fx-engine.js` both use the same `#chooseTargets` / `targets` branch structure: tremolo focus (0–0.16), delay/reverb wash (0.16–0.34), redistribution (0.34–0.58), ebb (0.58–0.73), surge (0.73–0.86) and free evolution (0.86–1). The donor's ebb and special-focus logic intentionally reduce other effects, so a downward tendency at mid/high levels is expected.
Deterministic 30,000-event samples from the **actual** current target code starting all five effects at the stated equal levels yielded mean target minus baseline:
- baseline 0.15: +0.2327
- baseline 0.30: +0.0910
- baseline 0.50: -0.0684
- baseline 0.70: -0.1824
- baseline 0.85: -0.2580
This is a donor-characteristic, level-dependent tendency, not an identified RC177 numerical mapping error. The global effect fader states map directly to unit [0..1] target generation, with interpolation applied back to [0..100]. No mathematical correction was made.

## NUMBER
- 1 / 2 / 3: how many eligible current Global Effects participate in each event (bounded by the enabled pool).
- ALL: all 5 eligible effects.
- RND: weighted choice of 1–5 with higher probability of 1–3.
- Selected effects are chosen for each event, not each animation frame; last-selected effects have reduced selection weight.
- Intensity is not counted.
- RATE independently selects the wait between events: LOW 55–110s, MED 30–65s, HIGH 16–36s.
- Consider `FX COUNT` as a future UI-label improvement; unchanged now.

## Layout and ownership
- The existing main machine dimensions, sidebar width, and right-hand modulation column are untouched.
- Shortened only the five Global Effects faders, retained both Global Intensity and Global Speed Override.
- Existing Auto Mix controls/state remain unchanged and independent from Auto FX.
- Auto FX/Efexascope suspend-resume event logic remains unchanged, including INF and Landing.
- No mature Auto Mix, Games, Oscillifilter/Delometer automation, per-track Filter DSP, or duplicate effects processors added.

## Tests
- 155/155 Node unit tests passed, including three additional diagnostic/UI tests.
- `node --check` passed for `fourtrack-wireframe.js`, `auto-fx-engine.js`, `efexascope-engine.js`.
- Browser tests not available: Playwright is not installed in this working copy.
- NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED.
- MANUAL VISUAL TEST REQUIRED — review compact AUTO MIX/AUTO FX panels and control usability in desktop browser.
