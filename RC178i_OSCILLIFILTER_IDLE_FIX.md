# RC178i — Oscillifilter four-line idle rendering

Root cause: the RC178h four-track scope renderer returned without drawing before the audio nodes were initialized. The old generic scope fallback then drew a single cyan sine wave.

Fix: the Oscillifilter scope always uses its four-track RGBY renderer, with or without live audio nodes. Missing lanes use zero signal and therefore render four dim, straight, evenly separated RGBY lines; each line becomes responsive and glows as that track's AUX1 signal becomes active. The old single cyan sine-wave fallback is no longer reachable for Oscillifilter.

Changes: `fourtrack-wireframe.js`, `index.html` build label, strengthened `tests/unit/rc178h-idle-visuals.test.js`.

No DSP, AUX, Delometer, or automation changes. 178/178 Node unit tests passed. Manual visual/audio review required.
