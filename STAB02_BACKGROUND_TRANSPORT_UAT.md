# GRIMISS Sound Factory — STAB-02 Background Transport UAT

## Scope and checkpoint
- Baseline: `Drone_Machine_FXLab_v1_3b_Chaos_Freeze_UAT.zip` (the user-approved v1.3b working build).
- STAB-01 and prior ZIPs were not overwritten.
- The ZIP contains no `.git` directory: original repository branch and commit cannot be authenticated from this source archive.
- Existing UI build label remains unchanged; no version-tag or main-branch changes were made.

## Architecture inspection and risks
- `fourtrack-wireframe.js`: transport PLAY/STOP/PAUSE button handlers call their command methods directly; STOP/PAUSE schedule fade and use a timer to complete transport state (`rampTransportDown`).
- `startClock` executes every ~40ms, mixing transport snapshots with waveform previews, tape SVG, level meters, scope drawing and automation. The old callback ran those expensive visual tasks even for hidden tabs.
- Six-ball physics in `fxlab-tap-editor.js` already caps elapsed time to 100ms and uses bounded substeps; there is no unbounded catch-up loop in that controller. It deliberately keeps DSP movement running with the editor hidden.
- Browser background timer throttling may delay JS callbacks; uninterrupted background audio does not imply JS timers are unthrottled.
- The multi-second latency was not reproduced or measured in Chrome/Edge here. Treat the UI scheduling as a **verified architectural risk**, not a proven sole cause.

## Code changes
1. `fourtrack-wireframe.js` — while document hidden, keep authoritative transport snapshot and existing automation/scrub processing active but skip waveform, meter, tape and AUX canvas/DOM updates in the 40ms loop.
2. On `visibilitychange`, reset the visual tick timebase and schedule one fresh visual reconciliation 80ms later, discarding missed visual frames; do not suspend AudioContext or reset the transport.
3. Add bounded in-memory diagnostic ring buffers (`window.DroneSTAB02`): `visibility` events (handler duration), `transport` events (button handler-to-command dispatch duration and time since tab return), and `longTicks` (40ms callback durations above 50ms). Limited to 120 entries per category. No log spam.
4. Wrap PLAY/STOP/PAUSE button callbacks with lightweight dispatch instrumentation, preserving direct calls to existing command methods.
5. `tests/unit/stab02-background-transport.test.js` — new targeted source invariants.

## Automated testing
- Before: 1,039 passed / 30 historical failed / 1,069 total.
- After: 1,042 passed / same 30 historical failed / 1,072 total.
- Focused STAB-02: 3/3 passed.
- `node --check fourtrack-wireframe.js`: passed.
- The original FX and tape DSP files are unchanged.
- Real browser testing: **not performed**; this source ZIP has no installed Playwright node_modules in the runtime. Audio latency before/after: **not measured**.

## Windows acceptance checklist
1. Launch via the existing Windows launcher. Test Chrome and Edge independently.
2. Play recorded audio, switch tabs for five minutes, return and immediately press STOP; repeat for PAUSE and PLAY.
3. Repeat for 15–30 minutes, and with all three animated scopes enabled.
4. Repeat with FX Lab six-ball CHAOS running, then FX Lab closed. Observe that balls continue affecting sound and no playback is lost.
5. Repeat with repeated tab switching and during recording/overdub. Confirm ordinary transport, loops, reverse and half-speed still behave normally.
6. If STOP/PAUSE delays recur, open browser DevTools Console and inspect `window.DroneSTAB02` for `transport` dispatch timing, long ticks, and visibility handler durations. These are **main-thread timing readings**, not sound-output latency or AudioWorklet acknowledgements.
7. Report browser, hidden duration, whether **audio** or only **visual state** is delayed, and the timing entries.

## Open issues / limitations
- Browser testing and before/after latency measurements remain outstanding. STAB-02 is a test candidate, **not a confirmed permanent fix**.
- The STOP/PAUSE motor ramp still uses a JavaScript timeout to settle the UI after its audio-parameter fade. Background timer throttling could delay that completion; no transport semantics were changed without reproducing the fault.
- Visual updates in other independent animation subsystems were inspected but not modified: broader changes require evidence of a specific bottleneck.
- Existing 30 historical unit failures remain, unchanged from baseline.
