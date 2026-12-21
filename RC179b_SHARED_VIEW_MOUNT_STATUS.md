# RC179b — Structural Games Mounting Repair

## Root cause
RC179a mounted `#droneGamesSurface` as an application-level absolutely positioned sibling of the Expansion layer. CSS then attempted to match a few pixel coordinates, while underlying four-track regions remained mounted and interactive behind that overlay. Expansion's established implementation used a full-machine coordinate layer with independently placed panels, so copying rectangles did not create a shared view system.

## Implementation
`index.html`: `#mainLeftViewSlot` is the common fixed left work-area parent; `#fourTrackView`, `#expansionSurface`, and `#droneGamesSurface` are direct child views. LeftBank and Centre now live inside FourTrackView. All three inherit the same slot coordinates. Audio, processing columns, scopes, and sidebar remain mounted outside this slot.

`style.css`: the slot occupies the existing left-region master coordinates x=34, y=75, 896×789 (native 1672×941). Within the slot, all three views use `inset:0; width:100%; height:100%`, without an independent outer transform. Five 4-Track and five Expansion hardware sections are re-based to slot-local coordinates. Games alone fits its existing 4:3 CRT inside the same slot. Obsolete Games overlay positioning rules are overridden by the higher-specificity structural selectors, and no longer control placement.

`fourtrack-wireframe.js`: `selectDroneView(view)` toggles one visible child without recreating transport, audio graph, Automatron, or Games runtime. The previous click flow is retained through existing Games `enter` and `leave` hooks. 4-Track elements are hidden as a complete view rather than painted over.

## Browser geometry verification
Verified using headless Chromium's DevTools protocol with CSS and app scripts directly embedded into an isolated page (because the browser blocks local-file and localhost navigation). At the current browser scale ~0.4665:

- Slot: x=15.861, y=61.988, width=417.990, height=368.074 CSS pixels.
- Expansion active: Expansion rect exactly equals slot, FourTrackView and Games display:none.
- Games active: Games rect exactly equals slot, FourTrackView and Expansion display:none.
- Four-Track active: FourTrackView rect exactly equals slot.
- Game CRT: 417.06 × 312.79 CSS pixels (4:3).
- Header and processing/scope/sidebar regions are untouched by view mounting.

`tests/browser/rc179b-shared-view.spec.js` adds a repeatable Playwright geometry/visibility/CRT test at two viewport sizes. Playwright was not installed locally, so this particular spec was not run here; the CDP browser verification above WAS executed successfully.

## Tests
- Existing 189 unit tests retained; one version-label assertion updated from RC179a to RC179b.
- Three additional structural regression tests.
- 192/192 tests passing.
- JavaScript syntax checks passing.

## Untouched
Block Buster, Alien Attack, Mushroom Run, Adventure, User Guide, Games controls and keyboard ownership, RGBY/Auto Mix, Efexascope, Tape/Global FX/DSP and transport were not changed.

## Manual checks still required
Visual: check CRT placement at desktop reference scale, fixed right columns, User Guide, no protruding faders.
Input: hold Z/X and tap SPACE with tape playing, return to 4-Track and verify SPACE transport control.
Audio: verify no interruption when switching views.
