# Sound Factory RC180z — Structural Track Layout Rebuild

Authoritative baseline: RC180y (preserved unchanged).

## Root cause
Previous passes relied on chained `!important` absolute positions. INPUT was offset from the button column; knobs, LEVEL and meter were absolute siblings. Increasing lane height did not distribute controls into distinct areas.

## Rebuild
`fourtrack-wireframe.js` now moves, without cloning, each original track's heading, INPUT, PAN, four-knob panel, status, LEVEL fader, real meter and button group into four nested bays. All old controls and listeners are retained.

CSS Grid supplies a left control bay (header, INPUT+PAN, four equal knobs, status), distinct vertical LEVEL and meter bays, and right button bay. Four tracks use identical markup creation and CSS. The existing 138px track heights and 552px four-lane Track-O-View height are preserved; increasing track height would require moving unfinished lower panels, which was explicitly disallowed in prior instructions.

## Static geometry (CSS target; **not browser-measured**)

- Main-left container old absolute left = 34px, new = 14px. Old width = 896px, new = 916px (first consumes 20px of left-side chassis margin).
- Track bank old left = 0 in the main-left container; still left = 0 in its newly extended container (absolute page left shifts 34px to 14px).
- Track strip old width = 322px; new width = 425px. Old/new height = 138px.
- Track-O-View old width = 574px; new width = 491px (83px donated). Its left boundary changes 322px → 425px relative to the extended container, and its page-right edge remains unchanged.
- Control strip 425px internal grid: flexible left control bay + 49px LEVEL + 18px meter + 55px buttons, with 4px gaps.
- Header: first 26px of control bay; INPUT/PAN: next 28px row (124px INPUT, remainder PAN); knobs: following flexible row of four equal cells with 38px knobs; status: last 13px.
- LEVEL: separate bay and 90px intended vertical slider travel; meter: separate bay with 111px displayed meter; button group: its own full-height four-row stack.
- Lower Tape Processing / Automatron / Scrub+Master panels remain at the same global coordinates; only their local `left` inside the shifted parent compensates by +20px. Other application audio files/DSP are unchanged.
- Existing 12-position per-track rotation controls and shared Track-O-View are unchanged functionally.

## Verification

- JavaScript syntax check passed.
- **367/367 unit tests passed**, including four new structural/source assertions.
- Chromium browser executable launches, but local `file://` and `http://127.0.0.1` navigation both return `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Therefore: **GRAPHICAL UI VERIFICATION NOT AVAILABLE**. The new widths and geometry are CSS targets, not measured bounding rectangles. Mouse hit-target and appearance checks remain outstanding.
- **MANUAL AUDIO TEST REQUIRED** after user opens this test build. No DSP or audio files were modified.

## Known limitation and release status

**This is an unverified RC180z test candidate, not visually validated or approved.** Open on Windows and confirm the hardware-reference composition, no overlap, input + pan isolation, four equal knobs, separate LEVEL/meter/button bays, scroll/clip safety, all control clicks and view switching. Do not proceed to Stage 2 based on this candidate.
