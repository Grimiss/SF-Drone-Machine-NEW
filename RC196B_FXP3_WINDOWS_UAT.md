# FX P3 — Full-height embedded Multi-Delay
Baseline: RC196B FXP2 Embedded MultiDelay UAT archive. Only the embedded face layout and scale-aware XY pointer mapping changed. Compact layout applies at every iframe width; the scope height adapts to available height, then the whole face scales to fit without scrolling. All controls remain present; at small sizes text and controls become smaller. The outer rack, DSP, gesture sequence engine, other instruments and effects remain unchanged.

Isolated Chromium tests passed at 1686×896, 1920×1080, 1366×768 and 1280×720, checking panel and footer bounds and all four knobs. Existing binding, recording, Rest LED, reordering, codec restoration, independent panels and offline audio tests passed. Actual Windows launcher and listening remain UAT. Full unit suite not rerun for this layout-only revision.

Extract into a new folder; launch as usual. Check the entire effect face is visible without scrolling, including SOFTEN, SPEED and TIME, FEEDBACK, SPREAD, MIX. Resize window and test XY drag, knob adjustment and gesture playback.
