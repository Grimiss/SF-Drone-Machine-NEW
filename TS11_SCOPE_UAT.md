# DM-P06R-PC04-TS11 — Scope physics and AUX visibility UAT

Baseline: TS10 Scope Physics UAT.

Changes: reposition bezel INF/SPEED controls 3px up and 15px right; speed range 2–200% without a percentage label, nonzero launch threshold; larger glowing reel; remove cassette outline; overscan FILTOSCILL traces horizontally; hide non-audible AUX1 traces and inactive AUX2 LEDs; skip inactive dots in cassette collisions; update moving-cassette collision impulse.

Audio/recorder/DSP architecture remains unchanged. Fourtrack wireframe changes are confined to scope rendering and AUX visibility and an AUX activity bridge.

Automated unit suite: 895 pass, nine pre-existing unavailable historical ZIP/fixture dependencies, no new failures. Chromium browser rendering could not be completed due to ERR_BLOCKED_BY_ADMINISTRATOR; Windows/Edge visual and sustained gesture UAT is required.

UAT: Verify bezel controls alignment; throw reel to every edge; test 2% INF ON movement; test cassette-to-active-LED edge deflection; check only AUX-fed tracks appear; verify waveform traces cover display while shifted; test original audio response.
