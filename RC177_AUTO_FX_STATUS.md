# Sound Factory RC177 — Auto FX + Efexascope ownership

## Source/changed files
- `auto-fx-engine.js` (new): ported donor AutoFxManager decision model, with explicit lifecycle and deterministic tick-based execution.
- `fourtrack-wireframe.js`: Auto FX state, global rack binding, manual effect controls, Efexascope event-owner subscription, compact UI.
- `index.html`: load new engine prior to main application.
- `tests/unit/rc177-auto-fx.test.js` (new): focused state, selection, suspension and manual change tests.

## Donor behaviour adapted
- Effect-count modes 1/2/3/ALL/RND (ALL now five current Global Effects; RND weighted for five).
- LOW/MED/HIGH pauses (55–110 / 30–65 / 16–36 seconds), 1.8 second initial run.
- Repeat-selection avoidance, staggered effect transitions (18–43 seconds), holds (5–15 seconds).
- Tremolo-feature, wash, redistribution, ebb, surge, free evolution, infrequent 15–20 minute home visits.

## Current effects
- Tremolo 0; Delay 1; Reverb 2; Phaser 3; Width 4.
- No old Filter destination is ported. Donor AutoFxManager's core effects list did not actually include old per-track Filter, so none was replaced there; Phaser was added as a new current fifth Global Effect.
- Current Global Intensity is **not** changed by Auto FX (donor AutoFxManager did not modulate it).
- Global Speed Override is **not** automated.
- Current `applyRackParams()` is called on existing nodes; no DSP graph replacements.

## Ownership
- `EfexascopeEngine` fires phase notifications; Auto FX subscribes to the existing RC176 ownership interface.
- Any active event pauses Auto FX before an event movement write. This covers manual trajectory, triggered flight and radar auto triggers through the same event engine.
- INF and Landing maintain suspension. The EVENT_COMPLETE transition resumes Auto FX; it remains OFF if disabled.
- Suspension holds the current selected effects, targets and elapsed time; resume rebases remaining movement from the post-event value, avoiding a snap.
- Repeated active phases are idempotent and do not spuriously resume.
- Manual input on any current Global Effect fader releases Auto FX ownership only for that effect until its next scheduled evolution.

## Session
- Enabled, countMode and frequency are plain serialisable state under `state.autoFx` in existing local state save. Exact mid-evolution envelope restoration on full session import is not implemented; in-flight timers and callbacks are never serialised.

## Scope
- RC176c radar visual refinements are preserved along with RC176a expanded column layout.
- No Auto Mix, Games, Oscillifilter or Delometer automation added.

## Validation
- Unit suite: 152/152 passed (145 pre-existing + seven new).
- `node --check` on `fourtrack-wireframe.js` and `auto-fx-engine.js`: passed.
- Live sound, tails, UI layout in actual desktop browser: **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO/VISUAL TEST REQUIRED**.
- Browser test run not claimed.
