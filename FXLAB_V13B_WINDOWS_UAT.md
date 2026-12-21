# GRIMISS Sound Factory — FX Lab v1.3b Windows UAT

This checkpoint adds a **TAPS** button to MULTI-DELAY. The button opens a separate, draggable six-ball editor. The existing FX Lab 2×3 modules, delay algorithm, reverb, chorus, phaser/flanger, tape saturation/compression, tremolo, metering, fader and tape machinery remain unchanged.

## Windows listening test

1. Extract the archive, double-click `START_DREAM_TEST.bat`, and open the local page in Edge or Chrome.
2. Load a recorded track. Open FX Lab, turn LAB ON, enable MULTI-DELAY, and set module MIX to a clearly audible level.
3. Click **TAPS** in the MULTI-DELAY header. A small floating window opens containing six numbered balls.
4. Drag ball 1 horizontally: its actual delay time changes from 50 ms to 8 s. Drag it vertically: the individual audible echo level changes. The numeric values in the panel must update.
5. Select each ball and move **PAN** to hear its different stereo position; adjust **PAN RATE** and **PAN DEPTH** to hear that tap move slowly over time. PAN values represent the base pan; SPREAD on the main module scales both base pan and modulation.
6. Alter the existing main **TIME** slider; the per-ball BASE time remains saved and the audible delay scales according to the existing DSP.
7. Confirm you can edit individual balls independently, and editing Track 1 does not affect Track 2.
8. Close the TAPS editor, reopen it and check the positions; save/load the tape and confirm the delay values restore.
9. Test the original delay FEEDBACK/SPREAD/MIX controls, reverb and FREEZE, FX chain reordering, reverse/half speed, tails, metering/fader and all-track playback.

**Input gestures:** drag a ball for time (left/right) and level (up/down). Click/select a ball to edit pan, pan modulation rate/depth and enabled state below the graph. Keyboard arrow keys also move selected ball, with Shift for larger steps. Drag the floating window by its title bar.

## Implementation

- Added `fxlab-tap-editor.js` and `fxlab-tap-editor.css` (optional control surface only).
- Updated `fxlab-phase1-ui.js` to expose the TAPS button and close the editor with FX Lab.
- Updated `index.html` to load the control surface.
- Added tests `tests/unit/fxlab-v13b-tap-editor.test.js` and `tests/browser/fxlab-v13b-taps.spec.js`.
- **No modifications to `fxlab-phase1.js` or audio DSP nodes.** The pre-existing independent `delays[0..5]` parameters are saved using the established FX Lab persistence interface.
- The visual editor is a new optional floating window, not the future gesture-recorder or full cinematic six-ball surface.

## Verification limits

The full Node unit suite completed with 1,035 passed / 30 existing failed tests and zero additional failures. The new three unit tests passed. Playwright runtime browser/audio UAT could not be completed in this execution environment because the Node Playwright test dependency is not installed; the browser spec is provided for Windows. This build has not been listened to or performance-tested on Windows by the assistant. The intermittent all-track silence fault remains unresolved and is not claimed fixed here. The original v1.3a archive remains unchanged for rollback.
