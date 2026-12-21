# RC167 / CP2 — FRS + Speed Mod Physical Tape Integration

## Scope
Strict follow-on to RC166. No UI geometry, recording-engine, scrub-engine, Tape Condition, Tape Type, Global Effects parity, or other unrelated subsystem changes.

## Files changed
- `fourtrack-wireframe.js`
- `index.html` (RC167 build/title text only)
- `RC167_CP2_FRS_SPEED_STATUS.md` (this report)

`style.css` is byte-identical to RC166.

## RC166 verification
RC166 already contained a single authoritative `transportClock` with position integration via `transportSnapshot()`, shared delta propagation to Fixed Loop / Polyloop track positions, and physical motor-ramp integration. RC167 extends that same clock; it does not create an FRS-specific clock.

## Legacy behaviour reused/adapted
The pre-Codex Loopbox principle that FRS changes the speed of an already-moving physical tape was retained. In RC167 this is adapted to the current four-track source array and current persistent shared rack rather than transplanting the old two-track implementation wholesale.

## Effective tape speed
The playback target is now expressed explicitly as:

`effectiveTapeSpeed = FRS rate × Speed Mod factor`

with the established FRS ratios retained:
- FOCUS = 1.0×
- RELAX = 0.75×
- SLEEP = 0.5×

The existing safety clamp remains in place.

## Position accuracy across rate changes
FRS / Speed Mod changes call `retargetRunningTapeSpeed()`.

While PLAYING or RECORDING:
1. the current transport clock is sampled at the exact current wall-clock instant;
2. the reached physical tape position and each Polyloop track phase are committed;
3. the same clock is re-anchored at that reached position;
4. velocity ramps smoothly from the currently reached velocity to the new target.

No source restart or playback-position reinterpretation is used for FRS / Speed Mod changes.

## Interaction with motor ramp
Transport clock records whether the current ramp is a physical motor ramp. If FRS / Speed Mod changes during an active PLAY motor ramp, RC167 preserves the original remaining ramp duration and changes only the target speed. This prevents a LONG/SHORT ramp from being replaced by an unrelated speed-change ramp.

Ordinary speed changes during steady playback use a short 140 ms smoothing transition.

## W&F
W&F was not rewritten. The existing modulation nodes remain connected directly to each active BufferSource playbackRate. RC167 changes the base physical motor rate underneath that existing modulation rather than adding a second W&F system.

The authoritative visual/transport clock follows the motor/base tape rate; it intentionally does not visually jitter with the small audio-rate W&F modulation.

## Fixed Loop
All tracks continue to derive position from the common physical clock and common loop length. FRS / Speed Mod retargets the running rate without resetting loop position or splice phase.

## Polyloop
Each track retains its independent loop length/start/phase. On every transport snapshot, all four tracks consume the same signed physical travel delta and wrap that delta inside their own loop length. Retargeting speed commits the exact reached per-track anchors before continuing.

## STOPPED / PAUSED
FRS and Speed Mod changes update target configuration only. They do not create a clock or move tape while STOPPED/PAUSED. FRS uses a lightweight UI sync so a PAUSED state is not accidentally converted to STOPPED by the broader legacy `sync()` routine.

## REW / FFWD
FRS / Speed Mod values may be changed while winding, but RC167 deliberately does not retarget the dedicated wind transport. The new selection takes effect for subsequent normal playback. Continuous hold-to-wind behaviour from RC166 remains untouched.

## Persistent shared rack
No shared-rack node is recreated by FRS / Speed Mod changes. Existing `applyRackParams()` updates the already-live FRS-sensitive modulation/effect parameters while Delay/Reverb nodes remain persistent.

## Keyboard regression
The existing central shortcuts remain unchanged:
- SPACE = PLAY / PAUSE
- `*` / Numpad Multiply = REC
- E = Main / Expansion
- editable-field suppression remains in place

## Validation performed
- `node --check fourtrack-wireframe.js` — PASS
- existing unit suite — 39/39 PASS
- static checks confirm FRS values, one effective-speed calculation, no `startPlaybackAudio()` call inside FRS/Speed handlers, preservation of motor-ramp duration, Fixed/Polyloop shared-delta logic, W&F connection, keyboard shortcuts and editable-field guard
- `style.css` byte-identical to RC166
- `index.html` differs from RC166 only by RC167 version text

## Browser/audio limitation
No automated browser/audio end-to-end run is claimed in this environment. Therefore audible clicklessness and real-time perceptual smoothness should still be confirmed on the normal desktop test setup. The code path now avoids source recreation and uses AudioParam ramps for the rate transition.

## Remaining limitations
- Full Scrub remains a later checkpoint.
- Recording engine / AudioWorklet / ONE PASS / CONTINUOUS / SOS remain unchanged.
- W&F remains the existing implementation rather than being reworked around an exact sample-level physical clock.
- Global Effects parity is intentionally outside RC167.
