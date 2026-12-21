# RC180t — Global Effects Knobs + Recovered Bipolar Filter (Partial Checkpoint)

## Baseline
RC180s authoritative complete source, no audio-engine replacement.

## Strict EQ blocker
Master TONE is NOT a bipolar tilt EQ. In `fourtrack-wireframe.js` its only audio node is `masterTone` (`BiquadFilterNode`, `type='highshelf'`, `frequency=2500Hz`). The existing mapping is `(state.master.tone-50)/50*9` dB, smoothed with `.02s`; `shared-rack.js` uses the same single high shelf. No complementary lowshelf exists. As instructed, no per-track EQ DSP/knobs were created. Do not interpret this build as the requested full four-knob layout. To implement genuine per-track tilt EQ requires separate explicit DSP approval.

## Global Effects (live rack)
New knobs directly under all five existing faders, signed range [-100,100], initial 0, double-click 0, drag and wheel, persisted via preferences and session state. Existing faders and effect graph untouched (except authorised Phaser feedback reassignment). New state `effects.knobs` is optional for old saves, defaults `[0,0,0,0,0]`.

- Tremolo RATE: multiplier `2^(value/100)` of current FRS/GLOBAL SPEED base: -100=0.5x, 0=1x, +100=2x, stereo L/R .005 difference retained; drift untouched.
- Delay TIME: multiplier `2^(value/100)` on FRS base, then global speed division, clamp base `.05..1.75` seconds, existing L/R offset and drift retained; `DelayNode` max 2s. Fader still changes wet gain/feedback/tone/drift.
- Reverb COLOUR: offset `value*0.09` dB to existing `-9+14*amount` wet high shelf, result clamped [-18,+14] dB; unchanged convolution impulse/dry-wet curve.
- Phaser FEEDBACK: fader no longer alters feedback. New `feedbackL = 0.12*(1+value/100)`, `feedbackR=0.105*(1+value/100)`. At -100 both zero; at 0 0.12/0.105; at +100 .24/.21. Effect bypass/section bypass sets feedback to zero. Phaser fader still controls wet/dry and sweep depth.
- Width RATE: multiplier `2^(value/100)` on original FRS/global-speed motion frequencies, original Haas stereo delays and panning retained.

## Legacy FILTER
Original source `D84M Drone Machince Build (5).zip` → `src/audio/TrackPlayer.js` filter constants, Biquad construction and `setFilter(value)`; independently adapted to each current track's reader pipeline, not donor transport code. Signal: source -> permanently typed highpass (HP neutral 20 Hz) -> lowpass (LP neutral 20 kHz) -> original mic/speaker Character -> rotation gate -> Level -> PAN -> AUX / main bus. Both stereo channels pass each filter without mono summing.

- Negative values engage LP. -55=>4500Hz/Q1.0, -100=>1200Hz/Q2.5.
- Positive values engage HP. +55=>320Hz/Q1.0, +100=>1100Hz/Q2.5.
- Centre neutral Q .7, dead-zone ±.001 DSP, exponential interpolation and original 0.025s target smoothing.
- Four independent `filter` track state values, default 0, −100…+100 UI, double-click neutral. Source restored for playback and non-destructive reverse/speed readers. Per-track filter value included in Save Tape and user preferences/session, backwards-compatible neutral for old saved tapes.
- Original graph per-track routing remains; pre-AUX same tonal process for main and sends. Original PCM untouched.

## Track presentation
Compact existing RC180r hardware strips remapped to FILTER / AUX1 FILTOSCILL / AUX2 DELOMETER at left, PAN above, Level vertical then meter then ARM / SOS / SOLO / MUTE at right. EQ slot **not implemented**: Master Tone failed prerequisite. No fake EQ.

## Files changed
`fourtrack-wireframe.js`, `index.html`, `style.css`, `user-preferences.js`, `tests/unit/rc179a-repair.test.js` (build label only), new `tests/unit/rc180t-effects-filter.test.js`, this report. No `shared-rack.js` modification.

## Automated and manual tests
Full Node unit suite: 345 passed, 0 failed. JS syntax validated. Real Web Audio/Win recording and knob hit targets **NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO AND UI TESTS REQUIRED**. Chromium screenshot capture timed out, so geometry not pixel-verified; pay particular attention to narrow control strips, Master/tape panels, and effect knob clearance.

## Known limitations
- EQ is blocked by the verified non-tilt Master Tone. Layout is necessarily partial (three rather than four bottom-row knobs).
- Knobs persist through user preferences and the current machine/session state. Old tape sources load FILTER at neutral.
- Live effects knob mappings are in the 4-Track live rack. `shared-rack.js` offline/common render mapping was not redesigned; parity of offline audio export with live new knob positions is **not established** and requires separate approval for shared/offline DSP modifications.
- Delay/reverb tails persist as before for ordinary transport, but effect toggle, wet muting and graph rebuild can still suppress them. No new tail policy introduced.
