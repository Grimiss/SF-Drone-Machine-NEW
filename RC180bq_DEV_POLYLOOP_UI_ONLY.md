# RC180bq development — Polyloop LOOP LENGTH UI-only correction

RC180bp remains authoritative. RC180bq is NOT a formal checkpoint.

In Fixed Loop, duration buttons are enabled and remembered selection is highlighted. In Polyloop, the group stays at identical geometry but is dimmed, buttons are disabled and no duration is highlighted. Switching back restores the selection; click guard prevents inactive writes.

Changed production files: fourtrack-wireframe.js (UI sync and click guard), style.css (dim/disabled styling). New test: tests/unit/rc180bq-loop-length-ui.test.js (11 passing). Complete suite: 697 passing, 0 failing. Recorder writer and capture untouched. Offline renderer unchanged. No variable-length Polyloop recording correction or destination publication.

Windows check: FIXED LOOP -> select CUSTOM -> POLYLOOP (dim, no selected duration, clicks disabled) -> FIXED LOOP (CUSTOM selection restored). Recording-length limitation remains.
