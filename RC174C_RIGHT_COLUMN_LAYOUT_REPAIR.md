# RC174c — Right-Column / Sidebar Scaling Regression Repair

## Exact root cause
RC174b's Oscillifilter HTML replacement accidentally included one extra closing `</div>` at the end of the Oscillifilter panel.

That prematurely closed `.scopeStack` immediately after Oscillifilter.

Consequences:
- Delometer and Efexascope became siblings of `.scopeStack` rather than children.
- The authoritative fixed-geometry selectors `.scopeStack > .scopePanel:nth-child(2/3)` therefore no longer matched them.
- Their canvases were free to participate in the wrong layout context, producing the giant red Delometer render and full-width/bottom Efexascope.
- The premature container closure also changed the DOM relationship before the Sound Factory sidebar, causing the sidebar to appear detached/shifted from the intended fixed rightmost geometry.

## Repair
- Removed only the accidental extra closing `</div>` in `index.html` and `_static_check.html`.
- Restored the exact RC173d parent/container structure:
  `.scopeStack`
    → Oscillifilter
    → Delometer
    → Efexascope
  followed by the Sound Factory `nav` sidebar.
- Kept the existing fixed Master Geometry coordinates:
  - Oscillifilter: x1270 y75 w275 h267
  - Delometer: x1270 y349 w275 h243
  - Efexascope: x1270 y600 w275 h264
  - Sidebar: x1552 y75 w96 h789
- The single global scaler / 1672×941 machine geometry was not changed.
- RC174b AUX1/Oscillifilter audio, four lanes, trace interaction, filter models and state were not changed.
- OPEN CONTROLS continues to use only the modulation column and hides the two lower panels while expanded; the sidebar remains outside `.scopeStack` and stationary.

## Regression protection
Added focused structure/geometry tests to prevent the three modulation panels escaping `.scopeStack` again.

## Manual visual verification
Still required in browser:
- CLOSED: all three compact modules in their RC173d slots.
- No giant Delometer waveform behind the machine.
- Efexascope remains compact.
- Sidebar remains fixed at the far right.
- OPEN CONTROLS fills only the modulation column.
- HIDE CONTROLS restores the exact compact stack.
