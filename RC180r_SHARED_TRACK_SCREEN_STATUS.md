# Sound Factory RC180r — track-control strips / shared Track-O-View

Baseline: RC180q. Scope: UI-only reflow. Stage 2 not started.

## Changes
- Kept each of the four existing track-control DOM strips, with identical fixed geometry. Moved original per-track Track-O-View lane DOM elements from separate mixer strips to a single shared screen container. No audio DSP, state, routing, timing, recording, automation or persistence functions changed.
- Track-control strip: x=0, width=322, height=123. Rows at y=0, 123, 246, 369, within 896x492 top working area. Old RC180q lane: width=896 with controls at left and inset miniLane x=316.
- Shared screen: x=322, y=0, width=574, height=492. Continuous dark background and one recessed bezel. Four 123px lane rows separated by three 1px translucent printed separator lines, no individual card outlines.
- Per-strip header: left upper, track RGBY; input left below header; pan upper-left below input; AUX pair centre-left; ARM/SOS/SOLO/MUTE vertical right bank; horizontal level below; vertical LED meter at rightmost edge.
- Waveform canvas, position, REV/half-speed/EDIT and 12 rotation cells, ALL/RND remain in their corresponding original miniLane DOM elements, now mounted into shared-screen lane rows. No changes to their handlers or mapping.
- RC180q lower panels remain: full Global Effects (five faders) -> Automatron -> Scrub/Master; physical tape/transport/FRS and tape processing column; right scope column; sidebar; Expansion and Games views.
- Source editor original overlay retained unchanged.

## Inventory
- Original 4 track strips preserved, with existing INPUT, PAN, AUX1/AUX2, ARM, SOS, SOLO, MUTE, LEVEL, meter and name/status DOM (name/status element preserved and displayed in a compact 10px band to make room).
- Original 4 waveform canvases and 48 total rotation cells preserved. Existing REV, 1/2 SPEED, EDIT, ALL, RND preserved per lane. No 4x control was introduced because RC180q no longer had one.
- No duplicate new track input, recording, effects, routing or processing controls created.

## Files edited
- fourtrack-wireframe.js: relocate original miniLane DOMs into one screen container; no DSP edits.
- style.css: override RC180p lane layout with fixed control-strip geometry and shared-screen visuals.
- index.html: RC180r display label.
- tests/unit/rc180p-horizontal-layout.test.js: legacy DOM topology assertion updated to RC180r arrangement.
- tests/unit/rc179a-repair.test.js: current build label assertion updated.
- tests/unit/rc180r-shared-screen.test.js: focused source/DOM integrity and shared-screen presence checks.

## Validation
- Unit suite: 332/332 PASS.
- `node --check fourtrack-wireframe.js`: PASS.
- Browser screenshot attempt: Chromium timed out; NOT visually verified.
- MANUAL UI TEST REQUIRED: precise hit targets, dimensions, styling, meter visibility, all four strips, view switching.
- NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED: playback, recording, live AUX, automation, edit, game/expansion continuity.

## Limitations
- The reference image mentioned by the pasted prompt was not attached in this turn; layout used the prompt's explicit control hierarchy.
- PAN remains the original horizontal slider rather than a knob to avoid new event-handling or parameter semantics. The header/input/aux/buttons/level/meter ordering is implemented.
- Source `name` status elements remain in DOM and visible as compact 7px text; legibility should be assessed at UAT before this is considered locked.
- No Stage 2 features implemented.
