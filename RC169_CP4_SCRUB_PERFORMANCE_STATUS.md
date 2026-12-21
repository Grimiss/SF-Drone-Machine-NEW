# RC169 / CP4 — Scrub Performance Restoration

## Scope
RC169 restores the non-destructive Scrub Performance controls on top of the RC168 live scrub engine and includes the requested interaction corrections. No Main/Expansion geometry was changed.

## Scrub Performance
- `SCRUB REC` arms capture of the next live scrub gesture.
- A completed live scrub gesture stores a single current performance layer as control data, not rendered source audio.
- Captured data includes a physical loop start phase plus distance-indexed signed scrub velocity samples.
- Recording a new valid gesture replaces the previous Scrub Performance rather than stacking layers.
- Recorded playback reuses the RC168 four-track scrub readers, direction-handoff/fade path, authoritative physical tape clock and persistent shared rack.
- `SCRUB MIX` blends the influence of normal physical tape velocity and recorded scrub velocity. 0% leaves normal transport effectively unaffected; 100% applies the full captured motion.
- `ERASE SCRUB` removes only the stored performance data and leaves all track audio, loop points and splice state unchanged.
- Manual live scrub takes ownership if used while recorded scrub playback is active; the recorded controller is stopped cleanly and can trigger again on a later loop pass.
- Fixed Loop uses the common physical loop start phase. Polyloop retains each track's independent loop phase while consuming the common signed physical transport motion.

## Interaction fixes requested with RC169
- PAN range tracks use an unfilled neutral slot; only the indicator/thumb remains coloured.
- SPEED MOD OVERRIDE uses the same unfilled neutral range slot.
- Double-clicking SPEED MOD OVERRIDE resets to the centre value `0%` and retargets the running tape smoothly.
- Machine labels/headings are now non-selectable during click-drag gestures, while editable text/number fields remain selectable.
- Range controls are no longer treated as text-entry fields by the keyboard-safety guard. Therefore SPACE still routes to the machine PLAY/PAUSE command after using a slider/other range control instead of operating the focused range control.
- Text/numeric/textarea/select/contenteditable fields remain protected from machine shortcuts.

## Files changed
- `fourtrack-wireframe.js`
- `style.css`
- `index.html` (RC168a -> RC169 build label only)
- this status document

## Validation
- `node --check fourtrack-wireframe.js`: PASS
- Unit suite: 39/39 PASS
- Static checks: PASS for RC169 build ID, unique IDs, ±12.5 Speed Mod range, double-click reset, Scrub Performance capture/playback/erase hooks, keyboard focus rule, non-selectable machine text and neutral PAN/Speed slider tracks.
- Existing project Playwright command remains misconfigured (`unknown command 'test'`), so no automated browser/audio claim is made.

## Remaining live checks
Real-time listening/interaction should still be checked on the desktop audio setup for: recorded scrub timing feel, rapid direction changes, intermediate SCRUB MIX musicality, Polyloop edge cases, and absence of clicks while Scrub Performance hands back to ordinary playback.
