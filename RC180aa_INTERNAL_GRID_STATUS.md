# Sound Factory RC180aa — Internal Left Control Bay Correction

## Baseline and scope
- Source: RC180z_UNVERIFIED; the original baseline is not modified.
- Correction is internal to the existing left control bay; the approved external LEFT / LEVEL / METER / BUTTON bays are unchanged.
- No DSP, audio, tape, transport, AUX, automation or lower-panel changes.

## Root cause and correction
The RC180z DOM already inserted HEADER, INPUT/PAN and KNOBS in that order, but inherited `!important` legacy `.panRow` grid placement (`grid-row:4`) and named-grid-area rules pushed PAN down into the knob row. Additional old positioning and fixed-height styles fought the nested grid and clipped legends.

Explicit row placement now enforces HEADER (26px), INPUT + PAN (24px), FOUR KNOBS (flexible 62px at measured 1672×941), STATUS (10px), with 2px gaps. PAN's original named child areas are explicitly constrained to one row. INPUT and PAN are siblings in the same row, not absolutely positioned relative to older buttons.

The original controls are not cloned or replaced; only EQ/FILTER legend markup changes: EQ clefs occupy opposite ends, FILTER's lower legend is LP / HP (FILTER stays above). LEVEL label is restored. The four independent hardware bays, outer track width 425px/height 138px, and Track-O-View width 491px remain fixed.

## Browser rendering and measured verification
This checkpoint uses Chromium through in-memory HTML/CSS/script injection (avoids blocked local navigation); screenshot `/mnt/data/RC180aa_render_check.png` and `RC180aa_BROWSER_GEOMETRY.json` contain the generated evidence at a 1672×941 viewport.

For each of TRACK 1–4, all 12 measured checks pass: header-before-input, input-before-knobs, no INPUT/EQ, INPUT/FILTER, PAN/AUX1 or PAN/AUX2 intersections; equal Y for four knobs; equal knob spacing; separate left/level/meter/button bays; status below knob row. All four tracks share the same dimensions.

Representative first-track bounds (browser pixels):
- HEADER: y=80..106
- INPUT/PAN row: y=108..132
- INPUT: x=19..143, y=109..131
- PAN: x=149..301, y=109..131
- Four-knob row: x=19..301, y=134..196
- EQ knob: x=33.8..71.8, y=145..183
- FILTER knob: x=105.3..143.3, y=145..183
- STATUS: y=198..208

## Regression validation
- `node --check fourtrack-wireframe.js` passed.
- 370/370 unit tests passed, including three focused RC180aa checks.
- Screenshot and bounding-box checks passed in Chromium (in-memory page; external browser/Windows still requires user testing).
- Live Web Audio/physical audio-interface playback, keyboard/mouse drag and saved project operations have not been manually listened to or validated on Windows.

## Files changed
- `style.css`: targeted precedence/row-placement corrections (outer geometry untouched).
- `fourtrack-wireframe.js`: EQ/FILTER legend markup only.
- `index.html`: build identifier only.
- Three existing version-identity test assertions updated to RC180aa; new `tests/unit/rc180aa-internal-grid.test.js` added.
- New status and browser measurement report.

No Stage 2 changes.
