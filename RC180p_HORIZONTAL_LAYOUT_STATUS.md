# SOUND FACTORY — RC180p horizontal track layout checkpoint

**Authoritative baseline:** RC180o (complete original ZIP). **Result:** RC180p. **Scope:** rearrangement of the existing main 4-TRACK UI only. **Stage 2:** NOT STARTED.

## Implementation

- The four *existing* `.track` mixer strips remain the original JS-generated elements, in TRK1–4 order.
- The four *existing* `.miniLane` waveform/rotation/REV/½ SPEED/EDIT elements are **reparented**, not copied, into the corresponding strip, with a guard checking `data-lane === data-track`.
- Each track strip uses one fixed horizontal layout: input/arm/SOS/mute/solo and AUX sends at left; horizontal PAN/LEVEL and track LED meter at left; waveform + REV/½ SPEED/EDIT + 12 rotation cells + ALL/RND at right.
- Physical playback, buffer, tape clock, transport, editor behaviour, recording, metering, mixing, effect routing, rotation and random regeneration code is unchanged. Only DOM reparenting and CSS layout were added.
- The existing original source editor is retained as an overlay over the four-lane bank, opened by the same EDIT handler. No new editor has been created.
- 12 rotation cells and ALL/RND reflect the actual RC180o build, superseding the prompt's outdated eight-cell/4× text.

## Before / after panel geometry (in fixed 1672×941 coordinates)

The origin of the main-left view slot is x=34, y=75, size 896×789.

| Panel | Previous main-left coordinates (x,y,w,h) | RC180p main-left coordinates (x,y,w,h) |
|---|---|---|
| Track-O-View overview | 0,0,503,289 | integrated into four lanes; editor overlay 0,0,896,492 |
| Mixer bank | 0,295,503,494 (4 vertical strips) | 0,0,896,492 (4 horizontal rows) |
| Single track | ~123×494 vertical strip | 896×120 with 4px inter-lane gap |
| Waveform / rotation region in each track | separate Track-O-View row | x≈316–892 within corresponding lane |
| Physical tape loop | 516,0,380,235 | 0,499,355,140 |
| Transport / FRS | 516,240,380,201 | 0,644,355,145 |
| SCRUB + MASTER | 516,449,380,340 | 361,499,535,290 |

Tape processing, complete Global Effects + Automatron, right-hand processor column and sidebar retain the RC180o positions outside the main-left slot. Expansion and Games surfaces and view-slot architecture remain unmodified.

## Inventory before / after

Full static markup control inventory is in `RC180p_CONTROL_INVENTORY.json`, captured **before** modifications. No controls were removed from `index.html`; all per-track mixer controls are still created from the unchanged original markup string; all 4 original miniLane subtrees are moved intact. No cloned/duplicate inputs or IDs were created.

### Four lane map (identical structure for each)

- TRACK 1 / red: original `.track[data-track="0"]` and `.miniLane[data-lane="0"]`; AUX1/AUX2, INPUT, ARM, SOS, MUTE, SOLO, PAN, horizontal LEVEL, LED meter, name/status, waveform, REV, ½ SPEED, EDIT, 12 rotation circles, ALL/RND.
- TRACK 2 / green: same original controls, indices 1/1.
- TRACK 3 / blue: same original controls, indices 2/2.
- TRACK 4 / yellow: same original controls, indices 3/3.

LEVEL's DOM `input.fader.level` range and JS binding are unchanged; only `writing-mode` and CSS width/height differ. PAN remains horizontal. AUX knobs and original meter are remounted, not reconstructed. No generic DAW controls or new graphics.

### Other panels retained

- The original `4-TRACK TAPE LOOP` SVG, reels, tape path, heads, capstan/pinch and splice visual is retained inside the resized tape panel.
- PLAY, PAUSE, STOP, REC, REW, FFWD, COUNT-IN, METRONOME, FOCUS, RELAX, SLEEP, and Speed Mod remain in the unchanged transport markup.
- SCRUB, SCRUB SENS, TONE, master VOLUME/MUTE and master meters remain in the original master markup.
- NORMAL, CHROME, METAL; TAPE CHARACTER, AGE/HISS/W&F/GAIN with SAT/COMP; NEW/WORN/DEGRADED retain their original Tape processing panel.
- GLOBAL EFFECTS still includes the entire original five effect switches and faders for Tremolo, Delay, Reverb, Phaser and Width, Global Intensity, Global Speed Override and section power; Automatron retains AUTO MIX/AUTO FX and rate/settings.
- OSCILLIFILTER, DELOMETER, EFFEXASCOPE and sidebar navigation/LOAD/SAVE/SESSION/EXPORT/SETTINGS retain their original markup/placement.

## Files changed / added

- `fourtrack-wireframe.js`: only add DOM reparenting of the four original lanes after creating original strips.
- `style.css`: append scoped RC180p geometry and orientation rules; no existing selectors removed.
- `index.html`: update build display/title to RC180p only.
- `tests/unit/rc179a-repair.test.js`: update obsolete build-label expectation to RC180p (Games keyboard assertions untouched).
- `tests/unit/rc180p-horizontal-layout.test.js`: five targeted DOM/layout/inventory checks.
- `RC180p_CONTROL_INVENTORY.json` and this checkpoint status document added.

## Verification and limitations

- `node --check fourtrack-wireframe.js`: PASS.
- `npm run test:unit`: **323 passed / 0 failed**, including five targeted tests.
- ZIP root `index.html` and archive integrity: check when packaging.
- **MANUAL UI TEST REQUIRED**. Chromium screenshot attempt did not complete. Check that all track controls and the compact tape/transport/master panels are legible and free of overlap or clipping. The condensed 145px transport is a particular risk and is not visually validated.
- **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED**. Test recording, 4-channel mapping, Polyloop independent lengths, AUX, Automation, effect tails and FRS from Windows.
- Live Expansion/Games switching, keyboard ownership, save/reload, and interactive routing are covered by existing unit/source tests but not browser-verified.
- No Stage 2 DSP, pitch-preserving stretch, fades or new editing systems were implemented.

**STOP after RC180p.**
