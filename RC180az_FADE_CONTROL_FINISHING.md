# RC180az — Fade Control Finishing

Starting checkpoint: RC180ay — TAPE VIEW Completion Pass. Original archive untouched.

Targeted visual and interaction changes:
- Source Edit fade envelopes begin at the lower START/END corners of the selected source window and meet the actual Source Gain indicator's live vertical position (clamped inside the edit region). Moving Source Gain updates the envelope graphics on the next existing editor refresh. No change to fade DSP or PCM.
- Curve handles now use horizontal dragging. Drag right raises the existing fade exponent, making initial Fade In shallower and initial Fade Out steeper; drag left does the opposite. REV visually mirrors horizontal direction appropriately.
- Rotation Pattern LEDs and ALL/RND buttons are both lowered by 5px, without moving ROTATION PATTERN text or changing 16-step behaviour.
- TAPE VIEW title bottom aligned at 20px with the arrow (title top 7px + 13px, arrow top 4px + 16px).

Changed: fourtrack-wireframe.js, style.css, index.html (checkpoint identification), six old version assertions, new tests/unit/rc180az-fade-geometry.test.js. Audio recorder, AudioWorklet, PCM writer, tape clock, SPLICE DSP and source-fade DSP unchanged.

Automated unit tests: RC180ay baseline 450 passed / 0 failed; RC180az final 454 passed / 0 failed. Windows/Edge pointer interaction and visuals require manual UAT.

Windows UAT: import a WAV, enter EDIT, adjust Source Gain and check both fade endpoints move to its indicator line. Check each fade begins at lower selected-region corner. Drag fade-in curve right (shallow start) and fade-out curve right (steep start), then reverse; listen for corresponding changes. Check LEDs+ALL/RND lowered 5px and TAPE VIEW label bottom aligned with arrow. Verify normal playback stability, Save/Load and no recording regression.
