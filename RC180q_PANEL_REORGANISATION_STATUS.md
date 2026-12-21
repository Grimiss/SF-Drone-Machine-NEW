# Sound Factory RC180q — Post-Horizontal-Layout Panel Reorganisation

**Authoritative baseline:** RC180p. **Result:** RC180q. **Scope:** layout/geometry and relocation of original DOM panel elements ONLY. **No Stage 2.**

## Structural implementation

Original `.tape` and `.transport` DOM elements are moved to `.processColumn`, above the existing `.toneRow`. The existing `.globalEffects` panel, its existing `.automationRow` (which is separated into its own sibling without duplication), and original `.master` panel are moved into one new `.rc180qBottomBank` within the existing `fourTrackView`. The four horizontal `.track`/`.miniLane` associations are untouched. Original CSS and JS audio systems are not modified. The inline placement script executes before `fourtrack-wireframe.js` initialises, preserving listeners/state bindings without duplicate controls.

## Before/after control inventory

Static `index.html` before/after counts: **201 buttons → 201 buttons; 30 inputs → 30 inputs; 8 canvases → 8 canvases; 88 distinct HTML IDs → 88 distinct HTML IDs.** Runtime-created four track strips and 48 rotation cells remain generated/mounted by the unchanged RC180p track machinery. Existing five effect switches and five effect faders remain, along with Global Intensity, Global Speed Override, Auto Mix/Auto FX and settings, Scrub/Sens, Master Tone/Volume/Mute/meters. Header, scope modules (FILTOSCILL, DELOMETER, EFFEXASCOPE), Sound Factory sidebar and Expansion/Games views are unchanged.

## Fixed geometry

Coordinates are `(x,y,w,h)` in the existing **1672×941** machine unless explicitly marked **main-left local**. Existing main-left slot is `(34,75,896,789)`.

| Element | RC180p | RC180q |
|---|---|---|
| Four horizontal track bank (local) | (0,0,896,492) | **unchanged** |
| Tape panel | (34,574,355,140) | (941,75,319,205) |
| Transport/FRS | (34,719,355,145) | (941,286,319,220) |
| Tape Type/Character/Condition | (941,75,319,237) | (941,512,319,352): 63px / flexible / 78px rows |
| Global Effects | (941,318,319,546) | **local** (0,499,365,290) |
| Automatron (formerly inside FX) | internal footer of Global Effects | **local** (371,499,241,290) |
| Scrub + Master | (395,574,535,290) | **local** (618,499,278,290) |
| Right processors | same fixed x1270 positions | unchanged |
| Sidebar | (1552,75,96,789) | unchanged |

Bottom order is **GLOBAL EFFECTS → AUTOMATRON → SCRUB + MASTER**. All five Global Effects vertical faders remain present. The mechanism's SVG and transport controls remain the original DOM components and gain no duplicated listeners. Tape Type/Character/Condition are vertically ordered beneath transport. Application size and global scale are unchanged.

## Files changed

- `index.html`: build RC180q and one early inline script to relocate the **existing** elements.
- `style.css`: append scoped RC180q fixed-geometry rules.
- `tests/unit/rc179a-repair.test.js`: update build-label assertion only.
- `tests/unit/rc180q-panel-relocation.test.js`: 5 targeted relocation/geometry/control-presence tests.
- This status report.

## Verification

- `node --check fourtrack-wireframe.js`: pass (unchanged audio script).
- `npm run test:unit`: **328 passed, 0 failed** (323 carried forward + 5 targeted).
- Static HTML inventory unchanged, no duplicate IDs, no cloned controls.
- **MANUAL UI TEST REQUIRED:** Chromium headless screenshot timed out. This checkpoint is not visually/browser validated. Check overlap/clipping, tape/transport readability, tape processing, all five FX faders, Automatron, Scrub/Master, and all four existing lanes.
- **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:** verify transport, recording, FRS, tape DSP, Global Effects, Auto Mix/FX, Master, and Expansion/Games switching on Windows.
- No new stretch, new EDIT, fades, or changes to tape clock, Fixed/Polyloop, source PCM, rotation, ½ SPEED or DSP. 

**Stop after RC180q.**
