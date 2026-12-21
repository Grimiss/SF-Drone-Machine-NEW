# RC196B FXP9 — browser script loading UAT
Baseline: untouched FXP8 ZIP. User screenshot shows Delometer fallback and "Uncaught SyntaxError: Unexpected end of input" at fx-v14-face-1-0.html?fxp8=1:630, via localhost port 5500. The archived document's full inline scripts parse successfully and line 630 is in the middle of Delometer drawing logic. A truncated/modified delivered inline script is plausible, but the actual Windows response was not captured; server causality is not proven.

All 15 generated non-Multi-Delay live documents now have explicit html/head/body tags and no inline JavaScript. They load a common error listener, shared gesture/visual code, host adapter and dedicated effect script in order. All URLs carry the FXP9 cache version. The original source templates remain intact. Approved faceplates, CSS, DSP, routing, IDs, state, gesture engine and Multi-Delay remain unchanged. The fallback diagnostics remain available.

Verification:
- 15 runtime pages fetched from local Python HTTP server; exact bytes match files and Content-Length, external script references parsed from actual HTML, all 18 unique scripts fetched untruncated and passed Node syntax checks.
- 33 focused tests passed, including the 15 faceplates executing their actual external scripts in browser order with a DOM fixture, state/controller and Canvas rendering.
- Not verified: Windows Live Server actual response, real browser pixel geometry/behavior, Windows listening. No claim that the user's exact issue is conclusively resolved.
- Close old server/browser tab, extract into a fresh directory, run START_DRONE_MACHINE.bat (port 8766) and check header FXP9. If using port 5500 instead, verify it points at the new directory and use Ctrl+F5. Test Delometer first and then Chorus/Phaser/Flanger. Provide any persistent warning screenshot. Keep FXP8 as rollback.
