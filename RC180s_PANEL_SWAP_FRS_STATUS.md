# Sound Factory RC180s — Tape / Global Effects panel swap and FRS visibility

**Baseline:** RC180r. **Result:** RC180s. **Scope:** fixed-geometry UI relocation only.

## Changes

- Reuse original DOM `.toneRow.tapeProcessing` and `.globalEffects` elements; move the former to the leftmost 365×290 bottom-bank position and the latter to the 319×352 processing-column position (x941, y512).
- Compact Tape Type / Character / Condition into 57px, 166px, 65px internal rows respectively. Preserve all three Tape Type choices, four Tape Character knobs, two LEDs, three Tape Condition options and section switches.
- Global Effects now has room for five vertical faders in a 221px band (each fader 184px tall), plus separate 39px Global Intensity and Global Speed Override rows.
- Transport/FRS remains in its existing 319×220 slot. Replace the undersized FRS row with flexible remaining height after 29px counter, 32px transport keys, and 28px recording-assist rows; FRS uses explicit 14px label, 29px button row, and 27px speed-override row.
- The four horizontal track-control strips, one shared Track-O-View, Automatron, Scrub/Master, tape mechanism, processors, sidebar, Expansion, Games, audio scripts and DSP are unchanged.
- No original controls were cloned, duplicated or deleted; original state/listener ownership is retained.

## Modified files

- `index.html`: RC180s build text and a synchronous DOM relocation before application initialization.
- `style.css`: appended scoped RC180s fixed-geometry rules.
- `tests/unit/rc179a-repair.test.js`: build-label test updated.
- `tests/unit/rc180s-layout-swap.test.js`: five targeted controls/relocation/FRS tests.
- This report.

## Verification

- Automated unit suite: **337 passed, 0 failed**.
- Chromium headless screenshot timed out; **MANUAL UI TEST REQUIRED** for panel clipping/spacing and button accessibility.
- **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED** to confirm unchanged FRS, Tape and Effects response on Windows.
- No Stage 2 DSP/editor work.
