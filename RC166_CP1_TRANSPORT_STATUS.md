# RC166 — CP1 Physical Tape Clock + Transport Restoration

## Scope
CP1 only. Current 4-Track UI/geometry and routing architecture remain authoritative. Mature physical transport behaviour was adapted from the pre-Codex Loopbox `PRE-CODEX-KNOWN-GOOD` reference without restoring the old two-track UI.

## Files changed
- `fourtrack-wireframe.js` — transport/tape-clock implementation and keyboard transport routing.
- `index.html` — build/title label only (`RC166`); no panel/control geometry or structure changed.
- `RC166_CP1_TRANSPORT_STATUS.md` — this implementation report.

## Legacy behaviour reused/adapted
Concepts adapted from the known-good Loopbox implementation:
- idempotent PLAY;
- STOP holds current physical tape position;
- PAUSE freezes exact reached position;
- signed physical transport motion;
- continuous spring-return REW / FFWD;
- audible 4× wind cueing through the existing persistent rack;
- transport motor ramp timing and integrated position during acceleration/deceleration;
- short anti-click source gating;
- FRS/speed changes retarget the live transport rather than rebuilding normal playback sources.

## Authoritative tape clock
`transportClock` is the sole moving transport model during PLAYING, RECORDING, REWINDING and FAST FORWARD. It anchors the current global tape position and all four track phases, then integrates signed velocity over time. Linear motor ramps are integrated analytically, so the displayed/held position reflects the distance actually travelled while accelerating/decelerating.

The global clock owns physical movement. Fixed Loop tracks derive phase from the shared global position. Polyloop tracks preserve their own anchor phase and apply the same physical travel delta modulo each track's independent loop length. No second per-track timer runs alongside the transport clock.

## PLAY / PAUSE / STOP
- PLAY while already PLAYING is a no-op: no source rebuild, position jump or loop restart.
- PLAY from STOPPED/PAUSED resumes from the held physical position.
- STOP no longer rewinds to zero. It holds the reached position.
- PAUSE holds the exact reached position and PLAY resumes from it.
- Recording-specific pause/resume is deliberately not rewritten in CP1.

## REW / FFWD
- REW and FFWD are now pointer-hold controls.
- Holding continuously moves the signed physical tape clock at approximately 4× current transport rate.
- Release holds the reached position.
- If wind started while PLAYING, normal playback resumes from the reached position on release, matching the legacy transport model.
- Wind audio is non-destructive and feeds the existing persistent rack; tape data is never rewritten.

## Motor Ramp
Expansion RAMP OFF / SHORT / LONG now controls physical playback-rate ramps rather than long output-gain fades.
- PLAY: SHORT 1.0 s / LONG 2.0 s
- PAUSE: SHORT 0.25 s / LONG 0.5 s
- STOP: SHORT 1.0 s / LONG 2.0 s
- OFF: immediate transport response with a short anti-click gate on source start/teardown.

During ramp-down the physical position continues to integrate from the changing velocity and is committed at the actual reached point before PAUSE/STOP.

## Track-O-View
The existing four-lane Track-O-View is unchanged visually. Waveforms, splice markers, editor playhead and physical tape splice now read the common clock-derived state. During Polyloop each lane derives its phase from the global travel delta and its own loop length.

## FRS / Speed
FOCUS/RELAX/SLEEP and Speed Mod Override no longer rebuild the normal four-track playback graph merely to change rate. The live physical clock is retargeted while preserving position, and existing source playbackRate parameters are smoothed toward the new rate.

## Keyboard shortcuts
- SPACE routes through the same PLAY / PAUSE commands as the physical buttons.
- `*` / Numpad Multiply routes through the same REC command, including the existing no-track-armed selection dialog.
- E retains the Main / Expansion toggle.
- All three are suppressed while focus is in input, textarea, select or contenteditable controls.

## Persistent rack protection
No shared-rack creation/destruction was added to transport commands. Track source lifecycle remains separate from the persistent Global Effects rack, so Delay/Reverb nodes are not recreated by PLAY/STOP/PAUSE/wind/reposition operations.

## Validation performed
- `node --check fourtrack-wireframe.js` — PASS.
- `npm run test:unit` — PASS, 39/39.
- Main `style.css` is byte-identical to RC165.
- Main `index.html` structure is unchanged apart from RC165 → RC166 title/build text.
- Static source checks confirm central `commandPlay`, `commandPause`, `commandStop`, `beginWind`, `endWind`, signed `beginTransportMotion`, SPACE, `*`, and E paths are present.

## Remaining limitations / deferred by CP1
- Recording still uses the existing MediaRecorder engine. Mature AudioWorklet/PCM recording, recording PAUSE/RESUME, One Pass/Continuous boundary behaviour and SOS are intentionally deferred to the Recording Engine checkpoint.
- Full mature spring SCRUB/audio-scrub engine is intentionally deferred.
- Browser automation is not claimed: the project has no runnable local Playwright binary in this build environment, and a direct headless Chromium smoke attempt did not terminate cleanly because the application keeps active timers/audio-style runtime loops. Unit/syntax/static validation therefore remain the verified checks for CP1.
- Audible wind uses the current four-track playback graph and reverse-buffer cueing. More specialised per-track reverse/wind interactions can be revisited with the later transport/audio fidelity work if needed; no destructive tape changes occur.
