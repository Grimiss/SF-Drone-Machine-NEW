# RC178e — AUTOMA-TRON live status readouts

Two small readouts are now rendered under the separate Auto Mix and Auto FX LOW/MED/HIGH controls.

- OFF — that automation engine is switched off.
- WAITING — enabled but transport is not playing, or is between scheduled movements.
- ENGAGED — Auto Mix has active parameter interpolations, or Auto FX has a running evolution event.
- MANUAL OVERRIDE — a manually touched parameter has temporary protection (other parameters continue automation).
- SUSPENDED — Auto FX is temporarily suspended by an Efexascope event, including INF and Landing. This is not a general Auto Mix state.

Priority: OFF > SUSPENDED (Auto FX) > WAITING (transport stopped) > MANUAL OVERRIDE > ENGAGED > WAITING. The indicators are read-only and do not modify audio, target generation, or automation state.

Changed: `index.html`, `fourtrack-wireframe.js`, `style.css`, plus focused unit tests. All required application files remain at the ZIP root.

Desktop visual verification and musical/audio verification are still required.
