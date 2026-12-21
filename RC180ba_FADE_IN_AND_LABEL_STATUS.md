# Sound Factory RC180ba — Fade In gesture and Rotation Pattern label

Starting checkpoint: RC180az (Fade Control Finishing). This is a targeted UI-only successor.

Changes:
- `fourtrack-wireframe.js`, inline Source Edit curve-pointer handler: reverse the Fade In curve handle's horizontal gesture while leaving Fade Out mapping and the existing fade gain DSP unchanged.
- `style.css`: remove the inherited dark `span` background from `ROTATION PATTERN` labels and explicitly keep the rotation panel transparent for all four lanes. Text, control positions, 16 rotation positions and tape view geometry are unchanged.
- `index.html`: build label RC180ba only.
- `tests/unit`: update the version checks; focused regression verifies Fade In gesture inversion, Fade Out preservation and transparent ROTATION PATTERN text.

Verification: `node --check fourtrack-wireframe.js` passed; `npm run test:unit` passed 455 tests, 0 failures. Manual Windows/Edge visual UAT remains required.

Windows checks: In TAPE VIEW select EDIT; drag Fade In curve control left/right and verify it now responds in the intended direction. Fade Out should remain unchanged. Close EDIT and check that ROTATION PATTERN labels have no dark strip on all four lanes. Confirm recording and audio remain unchanged.

Protected: recorder/AudioWorklet, PCM writer, source fade DSP, physical tape clock, transport, SPLICE DSP, Source Gain, Fixed Loop/Polyloop, waveform scrolling, tape persistence and unrelated UI geometry.
