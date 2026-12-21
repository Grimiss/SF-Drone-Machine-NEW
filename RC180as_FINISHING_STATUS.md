# RC180as — Track-O-View Finishing UAT

**An independent listening/UAT checkpoint derived from RC180ar** (RC180ae → RC180am splice prototype → RC180an WAV import → RC180ao → RC180ap → RC180aq → RC180ar). This is **not** a consolidation with the RC180ah–RC180al Hot ARM branch.

## Deliverable changes

- Track-O-View shows `TRACK n · XX.Xs` when authoritative track PCM exists; empty tracks show only `TRACK n`. The duration comes from physical track loop length, not source WAV length, FRS rate, elapsed time, or recorded segment length. The old mixer-strip recorded/status text is suppressed without changing strip geometry.
- Rotation Patterns use **16 physical loop traversals**, no sequencer/BPM clock; current rotation has a white rounded-square around the coloured ON/OFF circle. The heading `ROTATION PATTERN` appears immediately above the left of each 16-selector row. ALL and RND support sixteen cells; CUSTOM remains internally selectable through individual cells but has no redundant visible label. Old saved 12-step patterns preserve slots 1–12 and extend 13–16 deterministically by cycling the old pattern; new 16-step patterns save/load intact. The legacy 4X migration is preserved.
- EDIT opens a compact overlay within **only the selected miniLane**, leaving the other three miniLanes running/visible in their original sizes. The editor uses the original `editorSourceRegion` and `commitLoopRegionEdit` source-window operations for START, END and whole-window drag; full original PCM remains untouched. DONE closes it. One editor at a time. The former whole-Track-O-View editor markup/code remains dormant/hidden as a rollback safeguard, not a second active editing system.
- SOURCE GAIN: **−24 to +12 dB**, default and double-click reset 0.0 dB, per track. Drag the fine horizontal line vertically; readout appears on hover/drag. Adds a dedicated gain node **between the normal AudioBufferSourceNode and existing EQ/Filter/track mixer path**, including scrub/wind readers. The normal mixer LEVEL and Automatron LEVEL remain independent. Original PCM is never scaled or normalized. Save Tape stores this tape/source-owned value, older tapes default to unity, and WAV replacement, CLEAR and a newly replaced recording source reset it to 0 dB; SOS/overdub retains it. The Session's existing persisted track state naturally includes this value; no Preferences default or persistence system redesign.
- RGBY waveform peak raster, stable no-shimmer rendering, LEFT→RIGHT forward scroll, the existing physical splice indicator, REV/½-speed/EDIT/CLEAR order, confirmation-based audio CLEAR and hardware geometry are preserved.

## Code files changed

- `fourtrack-wireframe.js` — state migration/persistence, current rotation indexing, source gain stage/gestures, track loop-length labels, inline editor behaviour, record replacement source-gain reset
- `index.html` — 16 selectors, in-lane editor, Source Gain line, heading, temporary checkpoint title
- `style.css` — minimal in-lane controls and selection/white-square styling
- `tests/unit/rc180as-finishing.test.js` — 10 new regression checks; older tests asserting the prior 12-rotation model or obsolete checkpoint title were updated to the new expected behaviour

## Verification

- RC180ar starting unit baseline: **409 passed, 0 failed**.
- RC180as final unit suite: **419 passed, 0 failed**.
- Independent headless Chromium in-memory DOM/interaction smoke: no script errors, 64 rotation cells, four shared lanes, one active inline Edit without hiding other tracks; a 30-second test source allowed moving a 10-second window to approximately 4.95–14.95 seconds without resizing the physical 10-second loop; Source Gain drag increased the value to +10 dB without changing mixer LEVEL and double-click restored 0 dB. This smoke is NOT live Web Audio/microphone playback UAT.
- Direct browser navigation was blocked by environment policy; full Playwright browser test suite and manual Windows audio/UAT remain outstanding.
- No new tape clock, second reader, physical splice, source PCM processing, recording capture changes, DSP tuning, Session redesign, or named tape system.

**Recording clicks/pops**: Previously observed; currently non-reproducible after PC/application restart according to the latest user UAT. No recording-integrity fix attempted.

**Status:** IMPLEMENTED — WINDOWS VALIDATION REQUIRED. Use RC180ar as rollback. Stop after user evaluation.
