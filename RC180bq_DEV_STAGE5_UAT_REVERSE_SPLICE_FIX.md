# RC180bq Stage 5 UAT — Reverse splice marker direction
Track-O-View splice-marker offset now uses the per-track REV state to invert its visual travel direction. Fixed and Polyloop markers use the same rendering path. Physical tape clock, PCM, STOP/ACK, loop publication and splice DSP are unchanged.

Validation: 873/873 unit tests passed. JavaScript syntax passed. Browser test runner unavailable in this environment (Playwright command not installed). Windows/Edge visual UAT required. Development-only; RC180bp remains authoritative.
