# RC165 — Recording and Track Control Refinement

Implemented:
- REC with no armed tracks now opens a track-choice prompt (1/2/3/4/CANCEL); no automatic Track 1 arming.
- Count-in displays ascending beats (1, 2, 3, 4 for 4/4), then the next beat starts recording and displays red RECORDING for 3 seconds.
- INPUT cycles MONO 1, MONO 2, MONO 3, MONO 4, STEREO 1+2, STEREO 3+4; stereo pairs are routed as two channels when available.
- PAN labels centered; PAN tracks use a neutral unfilled slot; double-click PAN resets to 0.
- Double-click track level fader resets to 50%.

Validation:
- `node --check fourtrack-wireframe.js` passes.
- `npm run test:unit` passes 39/39.
- Browser automation not claimed; existing Playwright command remains outside this pass.
