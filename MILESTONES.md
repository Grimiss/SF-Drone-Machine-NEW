# RC148 — Master Geometry v1.0 implementation

- Fixed 1672 × 941 master coordinate system with uniform whole-machine scaling.
- Major panel regions mapped to Master Geometry v1.0 coordinates.
- Open continuous-loop tape mechanism replaces cassette internals without changing the tape-region boundary.
- Loop length moved to header; duplicate transport loop-length row removed.
- Scrub moved into the shared Scrub + Master region.
- Tape Condition corrected to NEW / WORN / DEGRADED.
- Auto Mix relocated to its own SF sidebar section; existing logic retained.
- Existing working control/audio logic preserved; unit suite remains 33/33.

# Sound Factory --- Autonomous Milestone Plan

## CP0 --- Protected baseline

`PRE-CODEX-KNOWN-GOOD` is immutable historical baseline. Autonomous work
occurs on `codex-development`.

## CP1 --- Oscillatron lock candidate

Implement three independent Scope / Filter / Pitch performance lanes and
final explicit Oscillatron checks from `specs/OSCILLATRON.md`. Do not
start shared-core restructuring until Oscillatron reaches a coherent
regression-tested lock candidate.

## CP2 --- Factory Working Loop foundation

Introduce Factory-owned Working Loop state and explicit
source/provenance model without redesigning module UIs.

## CP3 --- Commit/version system

Implement SOURCE / MODULE / FULL commits and preservation of original +
current committed + previous committed state.

## CP4 --- Module persistence and switching

Implement full inactive-module state retention, private uncommitted
experiments, processing suspension, and Commit / Leave Uncommitted /
Cancel semantics.

## CP5 --- Long-source handling

Implement Use Current Working Loop / Create New Working Loop from Source
with explicit ≤60s selection and provenance.

## CP6 --- D84M routing/commit architecture

Implement defined channel assignment plus COMMIT LOOP / COMMIT MIX
semantics without converting Factory core to four-channel.

## CP7 --- Performance Capture

Implement final-output capture, long durations, one-module-per-take
lock, live controls, WAV master, and tail-capture preference/default.

## CP8 --- Session restoration

Implement SAVE SESSION / CONTINUE restoration defined in
`MASTER_SPEC.md`.

## CP9 --- Cutting Room

Build functional wireframe against stable Factory core.

## CP10 --- D84M wireframe revision

Complete revised D84M integration/wireframe and parked D84M performance
features only where specification is sufficiently explicit.

## Checkpoint behaviour

At each successful CP: - run relevant tests, - commit, - write report, -
continue automatically to next approved CP. Do not wait for user
approval merely because a checkpoint succeeded. Stop/report only for a
true blocker or unsafe ambiguity. If independent approved work remains
safe, continue it.

- RC138: integrated TAPE-O-SCOPE into the 4-track machine above Master with fixed-footprint physical cover open/closed behaviour.


## RC138
- Removed redundant reel/tape strip from integrated TAPE-O-SCOPE.
- Four track waveform lanes remain permanently visible.
- HIDE/SHOW now affects detailed controls only. Hidden controls allow waveform lanes to expand to full section width; visible controls compress the lanes alongside the control bank.

## RC148
- Added GLOBAL INTENSITY horizontal macro slider beneath the five Global Effects faders.
- Added GLOBAL SPEED OVERRIDE horizontal macro slider beneath the five Global Effects faders.
- Increased Global Effects section height and reduced the four-channel bank height to create usable space without changing the overall machine footprint.


## RC148 functional control pass
- Four track channel controls now maintain live state: input, reverse, mute, solo, arm, pan, level, AUX sends, mic/speaker sim, X-FADE, loop trigger, splice and SOS.
- Transport, loop length, tape type, FRS, speed override, scrub controls, Character, Condition, Global Effects, Master and Auto Mix are interactive and persistent.
- Integrated TAPE-O-SCOPE detailed controls now maintain working UI state and remain linked to the shared four-track loop state.
- Auto Mix manipulates the real channel faders and shared Character state rather than a duplicate mixer.
- Bounce FX to Tape updates the chosen track state non-destructively at wireframe level.
- State is persisted locally so the wireframe reopens in the last-used control state.

## RC148 — Four-track input/record pass
- ARM now has an explicit red armed state and puts the transport into ARMED readiness.
- REC requires at least one armed track and requests live audio-interface/microphone access.
- IN1–IN4 route armed tracks to the corresponding available capture channel (falling back to the highest available input channel).
- Multiple armed tracks can record simultaneously.
- STOP/REC ends capture, decodes each track recording, and makes it available for immediate playback.
- PLAY now plays recorded track buffers through each track's level and pan controls; mute/solo/reverse are respected at playback start.


## RC148 — Four-track Loopbox regression recovery
- Treat the 4-Track as a direct four-track evolution of the locked Loopbox engine.
- One-touch REC auto-selects the first empty track when no track is armed.
- Existing unarmed tracks continue to play while another track records.
- REC punch-out returns to PLAYING rather than stopping the tape.
- Cosmetics/VU accuracy remain deferred while transport and recording behaviour are recovered.

## RC148 — Four-track Loopbox parity recovery
- Restored one-touch recording as the default four-track workflow.
- Restored count-in controls: ON/OFF, 1/2 bars, 3/4 or 4/4.
- Restored metronome ON/OFF, volume, TAP and entered BPM.
- Restored ONE PASS and CONTINUOUS recording behaviour.
- Existing recorded tracks remain audible while another track records.
- Per-track Mic Sim and Speaker Sim now process playback non-destructively and respond to their character knobs.
- TAPE-O-SCOPE now draws the recorded waveform for all four tracks and shows moving playheads and splice markers.
- Restored non-destructive ERASE HEAD playback modes: OFF / MASKED / ON.
- Restored splice ON/OFF, 45°/90°, GOOD/OKAY/BAD and MIX processing at playback level.
- Kept VU accuracy and final GUI polish deliberately out of scope for this recovery pass.


## RC148 — Layout consolidation
- Narrowed CH1–CH4 bank.
- Integrated TAPE-O-SCOPE moved beneath the VU row; waveform lanes remain visible while detailed controls collapse.
- Global Effects moved into the centre processing column.
- Right scope column widened and given TAPE-O-SCOPE-style SHOW/HIDE control drawers.
- OSCILLATRON renamed OSCIFILTER and refocused on filter movement; pitch keyboard and wave-modulation sections removed.

## RC154 — Tape Type / Global Effects vertical rebalance
- Increased the existing Tape processing panel height by 60 px without changing its x-position or width.
- Moved the existing Global Effects top boundary down by the same 60 px and reduced its height correspondingly, preserving the common bottom edge at y=864.
- Gave Tape Type a complete three-button row matching Tape Condition button geometry/spacing.
- Preserved all five Global Effects fader heights and recovered space by tightening only the lower macro-control spacing.
- No DSP, handlers, state, scaling architecture, major column widths, or unrelated panels changed.

## RC155 — Tape Type Padding + Load/Save Tape
- Minimal spacing adjustment around the existing Tape Type button row; no panel-boundary or machine-scaling changes.
- Added `LOAD TAPE` and `SAVE TAPE` to the bottom Sound Factory utility group above SESSION / SETTINGS / EXPORT.
- Tape persistence is separate from Session persistence and stores raw per-track PCM plus tape/loop-specific state in IndexedDB. Shared processing (Tape Type/Character/Condition, Global Effects, Oscillifilter, Delometer, Efexascope) is not baked into saved track audio.


## RC156
Main-machine simplification: Track-O-View waveform-only lanes with REV/EDIT; simplified track strips; immediate Count-In/Metronome toggles; Expansion Module navigation surface. Existing deep state preserved for later relocation.

## RC159 — FRS / Scrub + Master vertical repair
- Expanded Transport/FRS downward by 32 px while preserving the centre-column bottom edge.
- Speed Mod Override now fits wholly inside FRS with reduced internal padding.
- Scrub + Master reduced by 32 px and split into two internal columns.
- SCRUB is above SCRUB SENS in the left column.
- TONE now has a compact MUTE directly beneath it; Volume fader and stereo meters remain alongside.
- No DSP, handlers, machine scaling, or unrelated panel geometry changed.

RC160: Tightened track strip vertical spacing; PAN label moved above slider; extended channel faders and LED peak meters.

## RC161 — 4-Track Expansion Module
- Added hardware-style six-section Expansion Module surface: Track Loop/Playback, Mic/Speaker Sim, Recording Mode, Metronome/Count-In, Splice, Scrub Performance.
- Reconnected fully implemented state/DSP where available; preserved partial legacy-only features without inventing replacement DSP.
- Main 4-Track geometry/layout unchanged.


RC162: Expansion-only layout refinement — Mic/Speaker Sim integrated into track strips; five-panel two-row layout; keyboard-safe E toggle added. Main 4-Track unchanged.
