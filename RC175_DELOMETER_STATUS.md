# RC175 — Delometer AUX2 Reactive Stereo Tape-Delay Performance Instrument

## Scope
RC175 implements the Delometer prompt on top of RC174f and also applies the requested Track-O-View waveform colour change.

## AUX2 routing
Each track's existing `modo` knob is now a genuine continuously variable AUX2 send:
TRK1–4 post Mic/Speaker + Track Level + PAN signal -> independent AUX2 send -> independent Delometer stereo delay lane -> shared stereo Delometer return -> existing Sound Factory shared rack.

MUTE/SOLO gate AUX2 using the same mixer eligibility. The dry path is unchanged. Delometer return never reconnects to AUX2 sends or recorder/SOS inputs.

## Delometer DSP
Four persistent lane graphs use Web Audio primitives:
- stereo input GainNode;
- DelayNode with continuously modulated delayTime;
- low-pass repeat tone shaping;
- Sound Factory-written waveshaper saturation;
- feedback GainNode capped below unity;
- persistent LFO modulation into delayTime;
- wet-only StereoPannerNode driven by CRT spatial performance;
- input/wet analysers for genuine signal activity.

Playback-head position is one authoritative normalized state shared by all lanes. It maps continuously to delay time, with SPEED altering the tape-speed relationship. Moving delayTime continuously produces the intentional tape-delay pitch/time swoop rather than pitch correction.

NEW / OLD / DEGRADED alter Delometer repeats only through distinct cutoff, saturation, repeat loss and instability values. Main Sound Factory Tape DSP is untouched.

## DSP PROVENANCE
Newly written:
- `delometer-engine.js` mathematical mapping, envelope, collision, trail and performance helpers;
- Delometer Web Audio routing/DSP inside `fourtrack-wireframe.js`;
- Sound Factory waveshaper curve;
- DelayNode/LFO modulation, feedback, condition and panning logic.

Existing Sound Factory code reused:
- shared rack/master routing conventions;
- persistent-node/smoothing helpers;
- four-track post-level/post-pan tap pattern established by AUX1;
- track colour identity.

Third-party source/dependency:
- NONE.

Licensing:
- no new third-party DSP or external code dependency was added. Implementation uses standard Web Audio / standard DSP principles and original Sound Factory project code only.

## Physical tape mechanism
Expanded Delometer includes two reels, continuous tape path, fixed REC head and draggable PLAY head. PLAY-head X derives from the same `state.delometer.head` used to calculate delay time. Reel/tape animation is driven by one guarded Delometer animation loop.

## HEAD PERF
HEAD PERF has independent REC / PLAY / CLEAR state and bounded event storage. Recording replaces the previous head performance. Playback reproduces the head-position/timing path non-destructively. Clearing it does not affect DOT PERF or audio source PCM.

## Reactive CRT / DOT PERF
The existing Delometer CRT remains the centre of the expanded module. Up to four real-signal-driven dots use track colours:
1 red, 2 green, 3 blue, 4 yellow.

Input/wet analyser energy controls activation/glow and contributes to physical motion. No signal means no fake active dot. Dots have authoritative position, velocity, envelope, grab state and bounded trail history.

The same X state drives the corresponding wet-return StereoPannerNode, so CRT spatial movement has an audible relationship to the Delometer wet signal without rewriting the track PAN/dry image.

Implemented:
- smoothed signal energy / transient excitation;
- deterministic delay/feedback-driven stereo tendency;
- boundary bounce;
- LED-to-LED collision/overlap resolution;
- grab/drag;
- timestamped flick velocity;
- normal restoring/damping;
- INF reduced restoring/damping with hard velocity/coordinate limits;
- bounded comet trails with feedback-related persistence;
- DOT PERF REC / PLAY / CLEAR independent from HEAD PERF.

## OPEN / HIDE geometry
Compact Delometer remains in its established middle right-column slot.

OPEN CONTROLS expands only the existing 275px modulation column to its fixed 789px height:
UPPER PANEL
-> existing central Delometer CRT
-> LOWER PANEL

The centre CRT begins at the same vertical area as the compact Delometer slot. Oscillifilter/Efexascope are temporarily hidden while Delometer is expanded. Sidebar and main machine geometry/global scale are unchanged.

HIDE CONTROLS returns to the compact three-module stack without rebuilding Delometer audio nodes or resetting the performance/physics state.

## Track-O-View waveform colours
Recorded and live-recording waveforms now use the exact same authoritative track colours as the Track strips:
1 `#d95757` red
2 `#5ebf75` green
3 `#5a8fd8` blue
4 `#d6c24f` yellow

## Protected systems
Oscillifilter/AUX1, Global Delay, PCM recording/SOS, tape transport, Fixed/Polyloop, REV, FRS, Speed Mod, Scrub, Mic/Speaker, main Tape DSP, Global Effects, Master, Track-O-View timing and open-tape mechanism are not redesigned.

## Manual checks still required
NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:
- each AUX2 track alone and all four together;
- audible short/long head delay and slow/fast pitch swoop;
- Feedback and Modulation character;
- NEW/OLD/DEGRADED sound;
- stereo preservation and wet-only dot dragging;
- glow/transient response;
- collisions, comet trails, flicks and INF feel;
- HEAD PERF / DOT PERF record-play-clear;
- delay tails across STOP/PAUSE/wrap;
- OPEN/HIDE layout and stationary CRT placement.
