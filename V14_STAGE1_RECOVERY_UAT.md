# Drone Machine v1.4 — Stage 1 Tracks 1–4 Recovery UAT

Baseline: Drone_Machine_v1_4_Emergency_Recovery_Candidate_UAT.zip (untouched).
Scope: original tape-track rotary controls only. Tracks 5–8 closed lid, cassette, tape transport, Global FX, shared parallel audio and Multi-Delay DSP remain baseline code.

## Implemented
- EQ / FILTER / FILTO / DELO / FX LAB upper headings and five existing-style knobs on Tracks 1–4.
- Removed obsolete lower explanatory legends from track creation markup.
- The four FX LAB knobs use the existing shared AUX 3 send and mouse-wheel/pointer bindings; EDIT opens one shared editor.
- Fixed a verified visual initialization dependency: visual/refinement.js assumed an EQ legend existed; removing it previously threw before the existing physical knob SVG, cassette face and transport button visual initialization. Now the optional legend is guarded.
- Fixed another lifecycle issue: the FX LAB knobs mount after the existing physical-knob art pass. Reused the same physical SVG decorator for newly created FX LAB knobs. No new artwork system.
- Modified only existing local Stage 1 track CSS rules; no global visibility overrides, no broad redesign.

## Testing
- node --check of changed JS: passed.
- Full Node suite: 1,055 pass, 30 historical failures, 0 new. Tests run in extracted app.
- Chromium headless 1672 x 941: local/localhost navigation blocked by environment; rendered an in-memory HTML/CSS/JS assembled from the same source files with localStorage shim. DOM and visual checks: four rows × five knobs, knobs all have original SVG artwork and fit in their row; eight-channel closed lid visible; console page errors 0 after fix.
- Browser interaction: Track 1 AUX 3 wheel value 0 -> 2, other 7 sends unchanged; FX LAB EDIT opens existing shared window.
- Included image files stage1-inline.png and stage1-fx-editor.png from in-memory Chromium render. External relative assets cannot load in this rendering method; they are NOT a full visual/audio acceptance of the normal Windows page (cassette texture etc may be absent). Browser audio and Windows hardware tests pending.
- Original application and all other engine/mixer files CRC-match Emergency Recovery baseline.

## Windows test
Launch START_DREAM_TEST.bat (or the existing launcher included in this archive). Verify four rows with five original-style knobs; use mouse wheel on FX LAB then EDIT; check cassette and transport, both lid states and 5–8 mixer; listen to shared AUX 3 send, check no audio interruptions. Do not approve visually unless rendered normally in Chrome/Edge.

No Git branch or commit was supplied within the ZIP; no merge performed.
