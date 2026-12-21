# FX LAB v1.3b — Integrated MULTI-DELAY controls (Windows UAT)

This revision is based on the previous v1.3b Six Taps UAT ZIP. It is a UI integration correction only.

## Changes
- The MULTI-DELAY module itself always contains all six numbered, draggable delay balls while FX Lab is open.
- Horizontal drag controls tap base delay time (50 ms–8 s), vertical drag controls tap level. Keyboard arrow keys also work; Shift+arrow gives coarser steps.
- Selecting a ball reveals its PAN, PAN RATE, PAN DEPTH and ENABLED controls directly in the same module, below the ball plane and above the original four sliders.
- Removed the separate TAPS popup, its button, popup title bar and popup positioning logic.
- The six-module layout remains a 2 × 3 grid, with consistently sized module rows and the metering rails extended to suit. The main FX Lab editor remains draggable and non-modal.

## Scope / modified paths
- `fxlab-phase1-ui.js`: mount tap plane in MULTI-DELAY, remove TAPS button/popup lifecycle.
- `fxlab-tap-editor.js`: reuse existing state and drag mapping in a directly embedded control surface.
- `fxlab-tap-editor.css`: embedded styling and matched module/rail sizes.
- `fxlab-phase1.css`: small editor-width accommodation.
- `tests/unit/fxlab-v13b-tap-editor.test.js`, `tests/browser/fxlab-v13b-taps.spec.js`: updated tests for integrated control behaviour.

No audio-processing implementation or cassette/media asset has been modified. Session representation of the six delay taps is unchanged.

## Test results
- Targeted v1.3b tests: 3 passed, 0 failed.
- Entire Node unit suite: 1,035 passed, 30 historical failures (no new unit failures).
- Syntax checks: passed.
- The updated Playwright browser integration test was attempted, but local Chromium execution timed out in this environment. Live drag/layout/audio verification is still required on Windows.

## Windows UAT
1. Extract all files and start the same `START_DREAM_TEST.bat` launcher used for the prior UAT.
2. Open a track's FX Lab, verify six numbered delay balls are **already visible within MULTI-DELAY**; there must be no TAPS button or floating tap editor.
3. Drag each ball horizontally and vertically, audition with MULTI-DELAY enabled, and confirm delay timing/volume change.
4. Select a ball. Change PAN, PAN RATE, PAN DEPTH, ENABLED; verify changes are audible/visible and all four original sliders remain usable.
5. Switch to a different track. Verify independent positions and settings. Save/reload a tape and verify tap data persists.
6. Test reordering, FX Lab window dragging, input/output meters, output fader, DREAM reverb and transport; confirm none are affected.
7. Check that all two rows and meters fit at your normal Sound Factory display scale, without overlapping module controls. If the browser viewport is short, the FX Lab editor can scroll.

Keep the previous v1.3b ZIP and STAB-01 archive as rollback checkpoints. Do not advance to v1.3c until this integrated layout is visually approved.
