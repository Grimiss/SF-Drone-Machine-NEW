# DRONE MACHINE v1.4 — Eight-channel visual/control integration UAT

Baseline: `Drone_Machine_v1_4_Phase1_ParallelFX_ClosedLid_UAT.zip` (all 723 compared baseline files identical before modification). Rollback: that original ZIP, unchanged.

## Changed
- `fxlab-phase1-ui.js`: removes the four miniature AUX 3 strips, mounts a matching physical-style FX LAB rotary knob plus EDIT button in each existing tape-strip knob row; pointer drag, wheel, arrow keys and double-click zero; all four EDIT actions open the same shared FX Lab instance. The knob updates only the corresponding existing AUX3 send.
- `style.css`: five-column tape knob row, slightly compact original EQ/FILTER/AUX1/AUX2 knobs, new FX LAB EDIT button styling; no changes to tape controls or their playback/recording functions.
- `visual/v14-closed-lid-mixer.js`: rebuilt four matching channel strips, Orbitron coloured track headers, editable persistent 18-character scribble fields, source selectors with Phase-2 options disabled, three physical-style rotary knobs (AUX1/AUX2/FX LAB), EDIT buttons, PAN/BALANCE, faders, 20-segment meters, MUTE/SOLO and TEST toggles.
- `visual/v14-closed-lid-mixer.css`: retained existing closed-lid geometry with vintage industrial track controls and compact four-strip layout.
- `fourtrack-wireframe.js`: mixer scribble data persists (including backward-compatible defaults), original tape knob sync excludes the new FX LAB knob and correctly resynchronizes it, no audio graph/DSP changes.
- `tests/unit/stabilisation-visual-contract.test.js`: updates the obsolete old AUX3 strip assertion.
- `tests/unit/v14-mixer-visual-integration.test.js`: five additional visual/routing/persistence source contracts.

## Verified
- Full Node unit suite: 1,055 pass, 30 *pre-existing* historical failures, 0 additional failures (1085 total).
- New controls' static wiring and all shared graph tests pass.
- No FX DSP, tape PCM/recorder/transport, global FX, media or lid-open-control files have been edited.
- All 723 files in the source baseline compared byte-for-byte before modification.

## Remaining Windows UAT
Automated browser screenshots and live UI interaction/audio were **not** completed in this environment. Chromium returned `ERR_BLOCKED_BY_ADMINISTRATOR` for localhost; file URL navigation did not produce a screenshot. The layout is a test candidate, not an accepted visual match. Inspect both lid states at the normal 1672×941 machine resolution (without rescaling), check that labels and knobs remain inside their panels, and supply Chrome/Edge screenshots after testing.

Manual tests:
1. Confirm original tape Tracks 1–4 show EQ/FILTER/AUX1/AUX2/FX LAB with an EDIT button below FX LAB, and no miniature AUX3 strip.
2. Open the common FX Lab using EDIT on Track 1, then close it and open using EDIT on Track 8; confirm same 6 processors and same settings.
3. Move the FX LAB knob on each track independently and confirm only its own AUX3 send changes, with audio when a routed effect is enabled.
4. Check closed lid reveals four colour-coded mixer strips; open lid reveals all *original* extra controls unchanged.
5. Rename Tracks 5–8, save tape/session, reload, and verify names (up to 18 characters) persist.
6. Use source selector's TEST OSC or STEREO TEST and TEST ON/OFF; Phase 2 sources remain disabled placeholders.
7. Verify AUX1/AUX2/FX LAB knobs, PAN/BALANCE, fader, meter, MUTE and SOLO on four test generators.
8. Test tape transport/recording, AUX1/2 scopes, FX Lab 48 route LEDs, reverb/delay tails, six-ball motion and comet trails.

This ZIP has **not** been merged into `main`. It does not contain Git metadata, so branch/commit cannot be established from this source archive.
