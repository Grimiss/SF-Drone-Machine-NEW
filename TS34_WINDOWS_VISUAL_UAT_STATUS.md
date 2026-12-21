# TS34 — Closed-loop cassette visual correction — WINDOWS VISUAL UAT REQUIRED
NOT VISUALLY ACCEPTED. TS33 is preserved as previous checkpoint.

Changes limited to index.html visual script wiring; visual/ts31-bay-mechanism.js cassette presentation; visual/ts33-continuous-loop.js guard; new visual/ts34-continuous-loop.js; derived visual/ts34-shell-00.png through -09.png; tests/unit/ts34-closed-loop.test.js.

Reused earlier TS32 full-reel imagery on the independent TS31 left/right rotation nodes. Kept existing fixed reel axes (154,85), (266,85) in SVG space. One closed physical-width tape path rendered behind partially translucent cassette interior; legacy tape presentations removed from live TS34 mechanism. Blue splice position consumes existing #physicalSplice against #openTapePath, which in Polyloop represents the longest populated track. No independent movement clock. Existing head, pinch, lid and Tape Rack controls retained.

Unit suite: TS33 969 passed / 12 failed; TS34 975 passed / 12 failed, six new focused tests passed. Prior 12 failing checks remain and were not altered. Browser visual proof unavailable, therefore UAT must assess tape appearance and exact head-crossing sync; unit tests do NOT demonstrate live exact synchronisation or real-time tape motion.
