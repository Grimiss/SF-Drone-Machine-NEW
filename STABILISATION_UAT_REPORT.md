# GRIMISS Sound Factory — Minimal Stabilisation UAT (STAB-01)

**Source checkpoint:** `Drone_Machine_FXLab_v1_1_Functional_UAT.zip`, build label `DM-P06R-PC04 · FX LAB v1.1 HYBRID / TREMOLO · WINDOWS UAT`.
**Original archive SHA-256:** `379f9c3db253f817488be10dba461687f81a8b31298f5fd2ad51ac1168db4b10`.
**Rollback:** Retain the original archive unchanged. Re-extract the original ZIP into a clean folder to restore the exact source, rather than overlaying files from a stabilised copy. Never overwrite an existing user's tape/session storage. The original archive is intentionally NOT embedded inside this UAT ZIP.

## Changes made (tests and documentation only)

- Added `tests/unit/stabilisation-visual-contract.test.js` (four independent assertions protecting Affinity asset bytes, fixed cassette geometry, SVG layer order/telemetry and FX Lab editor/modules).
- Added `tests/stabilisation/affinity-asset-hashes.json` listing SHA-256 of all 24 cassette/mechanism PNG files.
- Added `tests/browser/stabilisation-visual-guard.spec.js` for Windows Playwright browser checks of the interface, cassette scene graph and FX Lab labels/controls. Tests create no new screenshot baseline and change no CSS.
- Added `tests/stabilisation/DSP_BOUNDARY.md` for a future AudioWorklet/WASM integration boundary.
- **No application JavaScript, CSS, HTML, audio processing code or Affinity artwork was changed.** This is a protected source checkpoint plus regression guards, NOT an audio-engine bug-fix release.

## Verification

- Baseline Node unit suite: **1015 total / 985 pass / 30 fail** (reproduced in this environment).
- Stabilised Node unit suite: **1019 total / 989 pass / 30 fail**.
- All 4 new targeted tests: **pass**.
- Browser Playwright: **not run here**. This execution environment blocks local HTTP and `file://` Chromium navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`); the added browser specs must be run on Windows with npm dependencies installed. No pixel-perfect screenshot baseline is claimed.
- No live Windows audio interface measurements or 8-hour endurance tests have been performed.

## Existing 30 failures — triage

1. **Missing external historical fixtures:** At least 9 failures directly relate to historical `/mnt/data` archives or prior `sf_baseline` files that are not included in this archive (two direct missing archive checks, six historical suite entrypoint failures caused by missing archived ZIP, one old baseline file). These are test-environment blockers rather than confirmed runtime defects.
2. **Obsolete version/geometry/structure assertions:** Several TS and RC tests expect superseded build identity strings, old module placements, or previous TS50 head positions; their failures are expected to require revision only after checking what current behaviour should be. Example: `ts47-tape-refinement.test.js` expects erase head Y=1128, while the approved TS55 crown contact uses Y=1137. These were deliberately not rewritten.
3. **Unresolved behaviour/compatibility assertions:** Other tests cover rack interactions, playback construction or historical invariant checks. Without executing matching browser and hardware cases or retrieving historical fixtures, they cannot responsibly be declared harmless. No assertions were disabled.

The test count should be interpreted as **a reproduced baseline with 30 outstanding failures**, not a clean pass or proof of commercial readiness.

## FX Lab routing investigation — unresolved, do not silently patch

`fourtrack-wireframe.js:startPlaybackTrack()` connects the per-reader processed signal to a persistent `fxLab.input`, then calls `fxLab.output.disconnect()` before wiring the current reader's rotation gain, track level and pan. `updateLiveLoopRegions()` starts replacement readers with `retainOld:true` and fades the old reader after the replacement starts. Disconnecting the common output during this overlap is a **confirmed source-level connection/lifetime conflict**, but its precise audible impact and the safest correction have not been established with a running browser/audio graph.

Removing `disconnect()` alone risks duplicate output paths. Moving gain after the shared Lab or changing reader/FX ownership could change approved crossfade behaviour or tails. No unsafe speculative fix has been applied. The smallest safe next test is an automated Web Audio overlap capture demonstrating tail continuity and stable gain during a 26 ms reader crossfade; it should determine the smallest correction.

## Recording AudioWorklet — allocation assessment

`fourtrack-wireframe.js:ensureRecorderWorklet()` creates a `Float32Array` copy for each incoming channel every worklet `process()` call, transferring buffers over `MessagePort`. At 48 kHz and 128 frames/quantum, a hypothetical active 4-channel input involves about **1,500 array allocations/sec** and **768 kB/sec of transferred PCM payload** (excluding objects and messages). This is a calculated workload estimate, **not a measured Windows heap allocation rate, GC pause or glitch measurement**.

Pooling would require explicit buffer-return ownership; naive reuse after transfer would access detached ArrayBuffers. SharedArrayBuffer requires appropriate security isolation. Since neither safe buffer-reuse design nor hardware performance benefit has been demonstrated, no recorder changes were made.

## Timing ownership

Normal playback uses audio-clock scheduling for `AudioBufferSourceNode` playback and automation of node parameters. `transportSnapshot()` computes physical state with `performance.now()` and `startClock()` refreshes at 40ms; `updateTapeMechanism()` dispatches `drone-physical-tape-phase`, observed by the cassette rendering. This supports a single **physical UI/state clock** but does NOT prove an audio-sample-clock-authoritative transport during timer throttling. No clock rewrite was attempted. A hidden-tab/throttling comparison against actual audio output is needed before changing it.

## Windows UAT checklist

1. Extract this archive to a NEW folder; verify the application launches with the current appearance.
2. Run `npm install` if Playwright deps are absent, then `npm run test:browser` and `npm run test:unit` in the project folder; capture the full console logs (expected historic failures are still present).
3. Confirm cassette shell, all three conditions, reels, head/pinch contact, lid and label positioning have no visual differences.
4. Open FX Lab on each track; confirm all six v1.1 names and controls render without displacement.
5. Load an existing tape, audition effects during overlapping loop edits, note any click, tail cut or sudden level change.
6. Record mono and multiple input channels while other tracks play; check capture fidelity and device responsiveness.
7. Save and reload an existing tape/session; verify original PCM and FX settings unchanged.

## Approval boundary

Do **not** mark the FX routing, recording allocator, timing authority or browser screenshot tests as fully validated. Their safe implementation depends on the pending browser/Windows evidence. This checkpoint intentionally leaves the working audio and visuals byte-identical to the latest v1.1 UAT source so FX development is not delayed by an unproven refactor.
