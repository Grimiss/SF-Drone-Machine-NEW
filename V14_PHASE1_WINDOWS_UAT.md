# GRIMISS DRONE MACHINE v1.4 PHASE 1 — INTEGRATION CANDIDATE

**Source baseline:** `Drone_Machine_V14_Comet_Trails_Integration_Candidate_UAT.zip` (the original is retained separately). The source ZIP has no `.git` metadata, therefore branch and commit cannot be certified. No merge was performed.

**Acceptance status:** Integrated implementation and automated graph tests; **Windows browser audio, screenshot/layout and performance verification are pending**. Do not replace the approved baseline until UAT passes. Chromium in this environment rejects both local-file and localhost navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`), so no audible Chrome/Edge acceptance was claimed.

## Checkpoint A — shared six-effect parallel FX

- `fxlab-phase1.js` adds `parallelDefaults`, `normalizeParallel`, and `createParallel`. It instantiates each of the existing six FX algorithms **once**. No oscillator, delay, reverb, chorus, saturation, phaser or tremolo algorithm was retuned.
- Eight independent gain-stage AUX3 sends feed 48 smooth switching gates (one per track/effect). These gates each feed one of six **independent effect inputs**. The processors are never chained with one another.
- Only existing **wet processing** is returned from each effect. Each effect has its own gain control; six returns feed one stereo bus and one overall FX return gain, connected to the original master rack. No dry feed is connected into this return, avoiding dry duplication and FX self-feedback.
- Playback for the four tape tracks remains dry through the same rotation, level, pan and global rack. AUX3 branches off **after** level/pan. Tape recording/overdub input is not routed through the shared FX bus.
- AUX3 sends for Tracks 1–4 are adjusted by the small **SEND** control in the existing track FX strip. `EDIT` opens the shared Lab. The 2×3 effect layout includes eight clickable routing buttons and a separate RETURN slider under each effect; former drag-to-reorder behavior is removed.
- Six-ball physics, CHAOS, FREEZE, approved 0.02× minimum BALL SPEED and Canvas comet trails are retained unchanged.
- FX tail bus remains connected to the rack when tape playback readers STOP/PAUSE. Muting source sends prevents **new** input, but existing wet delay/reverb tails can decay.

## Checkpoint B — Tracks 5–8 on closed control-access lid

- `fourtrack-wireframe.js` adds four independent source channels; none creates a tape loop, recording lane or waveform editor.
- Tracks 5–7 use silent-by-default independent tone-generator **test sources**. Track 8 uses two separate channel oscillators in a true stereo test source, with independent stereo balance rather than summing to mono.
- Controls: source test switch; AUX1/AUX2/AUX3; pan/balance; MUTE; SOLO; channel level; peak meter. Post-fader/mute/solo signals feed dry rack and respective AUX paths.
- `visual/v14-closed-lid-mixer.js` and `.css` draw four analogue-style strips **inside the existing closed-lid cover element** (`#lowerControlCover`). No lid geometry or controls revealed underneath were changed.
- Temporary tone sources start only when the user clicks `TEST OFF` (becomes `TEST ON`); sources are gated to safe levels and are initially silent. Instruments and hardware input capture remain Phase 2 only.
- AUX1 and AUX2 each get four additional independent processing lanes, preserving the original four scope-linked lanes and graphics. The three animated scope interfaces remain unmodified.

## Persistence and migration

- Main state persists `sharedFx` (all 48 routing LED states, six returns, shared output, six DSP settings and preserved six-ball physics) and `v14Mixer` (four channel settings).
- Saved tape-library snapshots also contain `sharedFx` and `v14Mixer`. Test sources always restart OFF.
- When an old four-track session lacks `sharedFx`, **Track 1's prior FX Lab effect parameters are chosen as the shared preset**. Tracks 2–4's prior per-track snapshots are preserved in saved data, not merged or used to overwrite the shared state. New AUX3 send levels default to 0% for safety. All 48 effect-routing LEDs default ON.

## Tests

- `node --test tests/unit/v14-shared-parallel-mixer.test.js`: **5/5 pass**, graph reachability, routing independence, wet returns, feedback prevention, migration and lid wiring.
- Full `node --test tests/unit/*.test.js`: **1050 pass, 30 pre-existing historical failures, 0 additional failures**, 1080 total. Seven prior tests were intentionally revised to assert the new routing architecture instead of removed legacy serial paths.
- Syntax-check each changed JavaScript file before packing.
- **Not verified**: real browser sample amplitudes, wet/dry sound of every effect in parallel, live tail levels, Chrome/Edge visual dimensions, live 8-channel CPU load, lid clicks with audio running, the full recording/overdub integration or user hardware listening.

## Windows UAT — recommended sequence

1. Extract ZIP. Launch using existing `START_DREAM_TEST.bat` and Chrome/Edge. Confirm the original four tape tracks still play, record, reverse and overdub.
2. Open shared FX Lab from a track; verify six effects in **fixed** 2×3 grid, each with LEDs 1–8 and RETURN gain. Move AUX3 SEND on Track 1 to ~25% and audition one effect at a time. Do not immediately turn on all six returns at high levels.
3. Toggle each of Tracks 1–4 off/on at REVERB and MULTI-DELAY. Verify existing tails remain but no new audio enters a disabled send. Test wet-only returns and routing independence.
4. Test TIME/SPREAD/MIX, throw/CHAOS/FREEZE and ultra-slow ball motion; confirm no changes to comet trails or approved DSP.
5. With the control lid **closed**, check TRACKS 5–8. Toggle one TEST source at a time. Check level, pan/balance, mute, solo, multiple solos, each AUX1/2/3 and effect-routing switches.
6. **Open the lid** and verify that all original EXTRA CONTROLS remain in their exact previous positions, with no audio interruption. Close again and confirm the new mixer remembers its settings.
7. Save and reload the tape/session; check all channel and shared FX settings, especially old tape compatibility. Test looping, pause/stop tail decay and extended playback.
8. Monitor browser console and CPU usage with 4 tape tracks, 4 test sources, 6 effects, physics and all three scopes active. If any live audio/recording defect occurs, return to the approved Comet Trails candidate.

**Rollback:** Keep `Drone_Machine_V14_Comet_Trails_Integration_Candidate_UAT.zip` intact. This candidate is a working source checkpoint, not a verified stable v1.4 release.
