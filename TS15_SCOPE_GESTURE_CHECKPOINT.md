# DM-P06R-PC04-TS15 — Scope Gesture UAT

Baseline: TS14. Scope-only interaction and bezel refinements.

- FILTOSCILL and DELOMETER: click empty CRT to reposition and begin a new throw, including during INF motion; existing direct icon grabbing remains.
- DELOMETER: preserve active LED grabbing by letting the original LED interaction take precedence.
- DELOMETER cassette: remove decorative glow without altering its collision footprint.
- EFEXASCOPE visible heading: UFX-A-SCOPE.
- UFX-A-SCOPE bezel: INF ON/OFF linked to existing timeMode; SPEED 2–200%, affects subsequent manual launch and ongoing INF motion. No new DSP nodes.
- Original Efexascope engine and recorder sources unchanged.

Tests: 906 pass / 9 baseline unavailable historical fixtures / 0 additional failures. Chromium navigation blocked by administrator; Edge UAT required.
