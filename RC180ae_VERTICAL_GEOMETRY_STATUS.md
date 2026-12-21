# SOUND FACTORY — RC180ae focused vertical geometry checkpoint

Baseline: RC180ad. New: RC180ae. Baseline archive preserved unchanged.

Changed application files: `style.css` (vertical-only rules), `index.html` (build marker and moving the existing MUTE button into its Master parent so it anchors to the full-height strip). Four legacy unit tests had their exact build-label expectation updated from RC180ad to RC180ae; their behavioral assertions were unchanged. No audio JavaScript or DSP modules modified.

## Rendered geometry (1672 × 941 fixed chassis)

| Item | Before | After |
|---|---|---|
| FRS/SPEED MOD section top / bottom / height | 391 / 499 / 108 px | unchanged |
| Global Effects x / width / right | 941 / 235 / 1176 px | unchanged |
| Master x / width / right | 1181 / 79 / 1260 px | unchanged |
| Global Effects top / bottom / height | 634 / 924 / 290 px | 506 / 924 / 418 px |
| Master top / bottom / height | 634 / 924 / 290 px | 506 / 924 / 418 px |
| Global Effects faders (all five) height | 91 px | 218 px |
| Master Volume fader height | 112 px | 227 px |
| Master stereo meter assembly height | 118 px | 233 px |

The FRS-to-effect/master gap is 7 px. Both panels have identical top, bottom and height. Combined Effects/5px gap/Master outer span remains 319 px at x=941..1260, matching Transport.

Unchanged Automatron rectangle: x=14, y=634, width=415, height=290. All other panels and scope/sidebar geometry retained.

## Verification

- Python Playwright Chromium DOM geometry check using inlined local source HTML, CSS and JS: measurements above confirmed.
- Render inspected: no overlap between FRS and new panels; five effect faders are equal length, Master mute sits at the bottom. **The isolated inline-source browser render did not fully initialise track bank and scope runtime visuals, so full-application graphical UAT is not claimed.**
- `npm run test:unit`: **383 passed, 0 failed**.
- Complete Playwright suite: not executed in this working environment; this is not a substitute for live browser and Windows audible UAT.
- No changes to audio DSP, audio graph, signal handling, automation, persistence or parameters.
