# Sound Factory RC180ad — Automatron and right-hand geometry refinement

**Authoritative baseline:** RC180ac (kept unchanged). **New checkpoint:** RC180ad. **Scope:** fixed UI geometry/radial selectors; addition of existing track FILTER to Auto Mix. The global Machine Character audio architecture, other DSP, tape transport, scopes, sidebar and Expansion remain unchanged.

## Changed source files

- `style.css`: fixed lower panel placement and narrower Global Effects/Master, wider left-aligned Automatron, RGBY/white radial selectors, compact Master control placement.
- `fourtrack-wireframe.js`: five-column/20-control radial Auto Mix matrix, five white radial Auto FX inputs, Filter writes to the existing `tr.filter` / `updateLegacyTrackFilter(i)` and the original knob, physical Filter gestures call the existing `rc178Manual` override.
- `auto-mix-engine.js`: existing AutoMixEngine `keys`, eligibility and target selection extended with the current bipolar `filter` field; no new filter nodes or DSP definitions.
- `index.html`: RC180ad visible build label.
- `tests/unit/rc180ad-filter-routing.test.js`: four new checks covering eligibility, parameter selection/override, existing Filter binding and selector structure.
- `tests/unit/rc178-auto-mix.test.js`: updated the single legacy assertion from 16 to the explicitly requested 20 routes.
- Three historical build-label assertions (RC179a, RC180u, RC180x tests) updated to RC180ad without altering their functional coverage.

## Rendered geometry (unscaled 1672 × 941 browser coordinates)

| Panel | RC180ac x, width, right | RC180ad x, width, right |
|---|---|---|
| Track bank left | 14 | 14 |
| AUTOMATRON | 409, 325, 734 | **14, 415, 429** |
| TAPE | 34, 205, 239 | 434, 205, 639 |
| MACHINE CHARACTER | 244, 160, 404 | 644, 160, 804 |
| SCRUB | 739, 110, 849 | 809, 127, 936 |
| GLOBAL EFFECTS | 854, 300, 1154 | **941, 235, 1176** |
| MASTER | 1159, 101, 1260 | **1181, 79, 1260** |
| TRANSPORT/FRS (unchanged) | 941, 319, 1260 | 941, 319, 1260 |

- Track bank and Automatron left edges match **X=14** (0 px error).
- Global Effects left and Transport left match **X=941** (0 px error).
- Master right and Transport right match **X=1260** (0 px error).
- Global Effects **235** + inter-panel gap **5** + Master **79** = **319 px**, equal to the 319 px Transport/FRS width.
- Automatron gains **90 px** width (+27.7%) compared with RC180ac.
- All six lower panels remain at **Y=634**, **height=290**, **bottom=924**. Scope column remains at 278/278/279px height with 7px gaps; sidebar remains unchanged.

## Eligibility and audio-control behaviour

- Auto Mix uses one existing `autoEligibility.mix` data source with five keys per track: LEVEL, PAN, FILTER, AUX1, AUX2. This is **20 independently clickable radial switches**, four RGBY rows using the actual current `colours[]` values.
- Auto FX retains its original five eligibility state fields, rendered as **five neutral-white radial switches**. Its engine/algorithm was not changed.
- FILTER targets use `state.tracks[i].filter` in existing `AutoMixEngine` event scheduling, interpolate in the existing bipolar **−100..+100** range, update via the original `updateLegacyTrackFilter(i)` DSP and synchronise the existing track knob.
- Manual physical Filter movements call the existing `rc178Manual(i,'filter',v)` to yield only that parameter for the original override/re-entry period. No additional Filter nodes, state stores or separate automation engines were introduced.
- Filter and other eligibility flags use the pre-existing persisted `autoEligibility` state and User Preferences snapshot. AUX=0 exclusion and all other Auto Mix semantics remain unchanged.

## Verification and limitations

- `npm run test:unit`: **383/383 passing** (379 existing tests, four focused new tests; one existing eligibility expectation updated to the newly approved 20 switches).
- Browser Chromium synthetic in-memory rendering: **0 JavaScript page errors**; actual browser bounding rectangles confirm all alignment targets; 20 Auto Mix + 5 Auto FX switches, functional click/state mutation, existing Filter writer changing the original track Filter knob and state (0 → −45), and **0 clipped interactive elements** in Automatron, Global Effects and Master.
- Real screenshot: `RC180ad_RENDER_CHECK.png`; structured measurements: `RC180ad_BROWSER_GEOMETRY.json`.
- Browser checks used inline-loaded project scripts/CSS with an in-memory storage stub due to file/localhost navigation restrictions. This verifies real Chromium DOM geometry and interactions but **does not verify real Windows audible DSP**, four-track physical recordings, or the full existing Playwright suite.
- **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:** filter LP/HP/neutral sweeps on all tracks; manual override/re-entry under active playback; multiple simultaneous filtering; gain consistency; AUX/Level/Pan regression; stereo effects and tails.
- Existing incomplete Bounce FX to Tape render, incomplete four-track offline parity and unverified end-to-end Session restore remain unchanged.

**No unrelated DSP change. RC180ad ends this checkpoint.**
