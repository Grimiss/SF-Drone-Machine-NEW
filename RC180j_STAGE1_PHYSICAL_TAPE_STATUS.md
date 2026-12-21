# Sound Factory RC180j — Stage 1 physical tape / rotations / half speed

Baseline: immutable RC180i ZIP (SHA-256 b853fc31327bfc186b2cc38d602da98316b4acb8186aaacdaf226f52a18ce91a).
Stage 2 pitch-preserving STRETCH and advanced EDIT are not implemented.

## Changes
- `fourtrack-wireframe.js`: a non-destructive source-window/physical-reader representation; physical reader with silence-padding and one audible source pass per revolution; reversible source selection; 8 physical rotations with per-track counters and ON/OFF gates; 8-cycle RND regeneration; half-speed per-track playbackRate and tape-head phase, layered after global FRS; clock-derived current rotation; SAVE TAPE metadata and backwards-compatible load; existing Track-O-View loop editor retained with original full PCM waveform display.
- `index.html`: RC180j label, four rows with REV / ½ SPEED / EDIT, eight rotation buttons, ALL / 4× / RND and CUSTOM indication; removed duplicated Expansion Module play-mode buttons.
- `style.css`: Track-O-View 209 → 289 px (+80); track strips 574 → 494 px (-80); main-left slot 896 × 789 unchanged; main geometry 1672 × 941 unchanged. The channel grid's flexible Level fader / meter row is nominally 258 → 178 px (31% shorter), with AUX, ARM, INPUT, SOS, MUTE, SOLO and PAN fixed dimensions retained. Track-coloured outline only indicates current physical rotation; ON fill is neutral.
- `tests/unit/stage1-physical-rotation.test.js`: new clock/selection/physical audio/rotation/half-speed/persistence checks.
- `tests/unit/aud-f1-loop-region.test.js`: two assertions updated because Stage 1 intentionally supersedes the old raw-buffer loop-start/reverse model; new assertions verify separation of physical buffer, source bounds and reverse selection. Tests not disabled.
- `tests/unit/rc179a-repair.test.js`: build-label assertion updated from RC180h to RC180j.

## Prior defect cause
The old reader set the loop end to `min(recorded buffer duration, configured loop duration)`. Thus 30 seconds of PCM looped every 30 seconds even when the physical splice marker followed a 60-second loop.

## Source versus physical tape
Original PCM stays in `trackAudioBuffers`. Each track records independent `sourceStart`, `sourceEnd`, `audioRegionDuration` (currently null, reserved for Stage 2 pitch-preserving offline render), `loopLength` (Polyloop physical duration), `halfSpeed`, rotationCount and rotationPattern. Fixed Loop uses the shared `state.loopLength`. The reader constructs a transient audio buffer of physical tape length with the source-window data at its beginning, capped non-destructively by physical capacity at the current effective speed; all unused samples are silence. It loops only at the full physical boundary, never at the shorter source duration. Splice processing is applied to the full physical-region buffer.

No PCM has been rewritten or deleted to implement windows, blank regions, reverse, half-speed or rotations. In Stage 2, processed audio-region caches can replace the first-stage selected source samples; every render must derive from the original PCM.

## Rotation behavior
One physical crossing per track increments/decrements its own `rotationCount`, driven by `transportSnapshot()`; rendering does not invent rotation time. ALL (`LOOP` legacy) enables every rotation, 4× enables rotations 1 and 5, CUSTOM uses the eight user-selected booleans, and RND generates one visible 8-cell pattern when enabled and again on that track's forward 8→1 transition. An RND pattern always contains at least one enabled cell. Pauses and view redraw do not advance rotations; OFF cells consume their full physical time. A ramped gain gate is before the existing rack and AUX sends, preserving downstream effect tails. Polyloop positions, lengths, and ½ speed multipliers determine independent rotation progression.

## Speed and reverse
Effective reader playbackRate = existing `effectiveTapeSpeed()` (FRS and existing Speed Mod Override) × (`halfSpeed ? 0.5 : 1`). FRS FOCUS/RELAX/SLEEP nominal settings 1.0/0.75/0.5 give ½-speed nominal 0.5/0.375/0.25 (subject to existing Speed Mod Override). These are ordinary speed changes: pitch is not corrected. REV reverses only selected source audio, not the blank tail. The source buffer and per-track physical head phase both use the multiplier.

## Persistence
Existing application state saving persists the track metadata. Existing IndexedDB tape-library tape state version remains unchanged; optional per-track `loopStart`, `sourceStart`, `sourceEnd`, `audioRegionDuration`, `halfSpeed`, `rotationCount`, and `rotationPattern` fields added and restored. Older saved tape files use safe defaults. The original PCM remains in the same tape-library audio representation. This is not the Stage 2 STRETCH persistence system.

## Validation
- All 280 Node unit tests pass, including 26 Stage 1 cases (the original 254 suite retained with 2 superseded AUD-F1 assertions updated and 1 old hard-coded build label updated).
- `node --check fourtrack-wireframe.js` succeeds.
- Chromium browser automation navigation is blocked by the environment administrator; no live Web Audio or interactive visual testing was possible.
- No actual audio-interface playback, mic recording, audible clicks/tails, performance-load, or save/reload in a real Windows browser verified.

## Manual testing priorities
1. Record 30 seconds; select 60-second Fixed Loop: verify audio once + 30 seconds silence; no early repeat and splice at the shared physical boundary.
2. Fixed-to-Polyloop with independent lengths, including a nonzero source-start selection; verify four independent rotations/splices.
3. Toggle half-speed per track in FOCUS/RELAX/SLEEP and with REV, inspect pitch, timing and audible material cap.
4. ALL, 4×, CUSTOM and RND over 9+ physical revolutions; confirm visible outline also visits silent rotation and RND pattern changes only at 8→1.
5. Switch views while playing, pause, resume, reverse, stop and restart; check for discontinuities, stuck rotation gating and effect-tail truncation.
6. Open existing EDIT: check entire original waveform remains visible, source START/END and pre-existing controls still work, no audio deleted.
7. Save/load a tape carrying custom/RND pattern, half-speed and source window; verify previous tape files still load.
8. Verify new layout and shortened faders with the user's actual scaled 1672×941 Windows browser.
9. Explicitly check armed/overdub recording with half-speed tracks; Stage 1 deliberately does not rewrite the legacy PCM capture engine, so this workflow has not been audio-verified.

## Known limitations
- No pitch-preserving STRETCH, Stage 2 offline rendering, graphical source window drags, fade handles/curves.
- The existing EDIT modifies source START/END and Polyloop physical length together, as before; complete independent advanced placement UI is deferred to Stage 2.
- Stage 1 builds physical padded buffers for readers; large loops / high-frequency drag and source re-rendering require CPU/memory profiling on Windows/macOS.
- The existing recording PCM engine was not redesigned; half-speed recording/SOS correctness is NOT confirmed and must be explicitly tested. Reader half-speed has been implemented, not a new recording algorithm.
- Source-window rate changes may crossfade/recreate readers; actual click/pop behavior requires listening.
- Browser interactive UI and sound tests have not been completed. Session metadata and separately stored tape PCM still follow their pre-existing architecture.

Original RC180i ZIP unchanged; Stage 2 not begun.
