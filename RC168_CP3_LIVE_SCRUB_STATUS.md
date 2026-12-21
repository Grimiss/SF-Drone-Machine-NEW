# RC168 / CP3 — Live Tape Scrub Restoration Status

## Scope

RC168 restores live tape-style SCRUB beneath the current 4-Track UI. No UI geometry, Main/Expansion layout, recording engine, Scrub Performance capture, tape processing DSP, Global Effects DSP, splice DSP, or save/session/preferences architecture was redesigned.

## Files changed

- `fourtrack-wireframe.js` — live scrub engine and current SCRUB/SCRUB SENS bindings.
- `index.html` — build label/title only, RC167 → RC168.
- `RC168_CP3_LIVE_SCRUB_STATUS.md` — this report.

`style.css` is byte-identical to RC167.

## Legacy Loopbox behaviour reused/adapted

The trusted pre-Codex scrub implementation in `app.js` was used as the behavioural reference, especially:

- physical signed scrub velocity rather than seek/restart;
- gesture speed driving tape speed;
- forward/reverse reader selection;
- the calibrated Scrub Sens multiplier;
- smoothing and zero hysteresis around stationary motion;
- short fade-to-zero direction handoff before swapping reader direction;
- persistent shared processing rack separated from disposable reader/source lifecycle;
- return to the exact physical position reached during scrub.

The old two-track UI and its independent Loopbox state model were not restored.

## Four-track adaptation

One SCRUB gesture controls the shared physical transport. Up to four audible scrub readers are created from the current track buffers. Each reader preserves:

- track Mute / Solo eligibility;
- track Level;
- track Pan;
- per-track Reverse (combined with scrub direction);
- existing Mic/Speaker processing when enabled;
- routing into the same persistent shared rack;
- existing W&F AudioParam modulation.

For Polyloop, each track continues to use its own loop start/length/phase while movement derives from the shared physical transport delta.

## Authoritative tape clock

RC168 does not add a scrub position clock. During a scrub gesture, the RC166/167 `transportClock` is temporarily owned by scrub motion.

- normal transport position is snapshotted at scrub entry;
- scrub velocity is applied to that same signed physical clock;
- `transportSnapshot()` continues to update global and per-track positions;
- Track-O-View therefore reads the same position used to start the scrub readers;
- on release, the reached position remains authoritative for subsequent PLAY.

## Audible forward/reverse scrub

Forward scrub uses forward readers unless a track's REV state requires the reversed buffer. Reverse scrub swaps to the opposite reader orientation. BufferSource playback rates remain positive; direction is represented by the selected forward/reversed reader, matching the mature Loopbox technique.

Gesture velocity is bounded to the stable scrub range and smoothed before driving the physical clock/readers.

## Direction handoff / anti-click protection

When scrub direction crosses the hysteresis threshold:

1. physical scrub velocity is braked toward zero;
2. current track reader gains fade to zero over approximately 30 ms;
3. old readers are stopped/disconnected without destroying the shared rack;
4. opposite-direction readers are created at the exact held physical position;
5. new gains fade in and the physical clock accelerates into the requested direction.

The desired direction is retained while a handoff is busy so rapid back-and-forth input does not intentionally create parallel reader sets.

## SCRUB SENS

The visible RC167 0–100 knob is retained. Its value is mapped onto the mature Loopbox sensitivity multiplier:

- minimum ≈ 0.4× gesture response;
- centre = 1.0×;
- maximum ≈ 1.8×.

Vertical pointer speed on the existing knob interaction is converted using the legacy hand-speed calibration principle. Wheel changes use the same signed velocity path.

## FRS / Speed Mod handoff

Scrub temporarily owns tape velocity. FRS and Speed Mod values are not reset or duplicated.

On release from a previously PLAYING state, normal playback readers resume from the exact scrubbed-to position and return to the currently selected effective FRS × Speed Mod target speed through a short rate ramp.

STOPPED/PAUSED scrub holds the reached position and does not start normal playback on release.

## Fixed Loop

The authoritative clock wraps against the current Fixed Loop duration. Scrub readers loop over the same Fixed Loop region, so forward/reverse travel and Track-O-View remain phase-related across the boundary.

## Polyloop

The shared scrub gesture supplies one signed physical travel delta. Each track derives its position by wrapping that delta against its own loop duration, preserving the current Polyloop model instead of replacing it with the old single-loop assumption.

## Deliberately not implemented in RC168

- SCRUB REC capture layer;
- SCRUB MIX processing;
- ERASE SCRUB engine;
- recording while scrubbing / recording pause-resume;
- any AudioWorklet recording changes.

The existing Scrub Performance UI/state is left intact for RC169.

## Validation performed

- `node --check fourtrack-wireframe.js` — PASS.
- Existing unit suite — 39/39 PASS.
- Static checks confirm the old absolute `state.position = curve * loopLength` seek/restart SCRUB mapping is removed from the Main scrub binding.
- Static checks confirm four-track scrub readers, signed transport-clock integration, W&F connection and persistent-rack routing are present.
- `style.css` SHA-256 matches RC167 exactly.
- No Main/Expansion CSS geometry changes were made.

## Manual/audio verification still required

This environment does not provide a reliable real-time audio-interface/browser listening test. The following should therefore be checked on the normal desktop/audio setup before calling the perceptual tuning final:

- audible forward/reverse scrub quality at low/high gesture speeds;
- rapid direction handoffs for residual clicks/crackle;
- exact subjective SCRUB SENS feel;
- Fixed Loop splice-boundary scrub sound;
- four different Polyloop lengths during extended scrub;
- Delay/Reverb tail continuity by ear;
- long rapid-scrub CPU/source stability.

No end-to-end browser/audio pass is claimed for those perceptual checks.
