# RC180bo — SHARED TRACK DSP BOUNDARY

Status: candidate for Windows UAT. Authoritative baseline until UAT approval: RC180bn — AUTOMATRON DISPOSABLE-STATE OWNERSHIP.

## Scope
- Live-only Web Audio track DSP boundary. `applyLegacyTrackFilter`, `applyTrackTiltEq`, `connectTrackCharacterChain`, and `createTrackPanStage` now accept explicit processing contexts. Existing live callers pass `audioCtx` explicitly. The same Filter, Tilt EQ and PAN/BALANCE algorithms, parameters, smoothing and node topology remain authoritative.
- Source Gain and LEVEL topology unchanged; Rotation gate remains between FILTER and LEVEL.
- Track-O-View CLEAR confirmation replaced with compact Sound Factory-styled CANCEL/CLEAR modal. The existing `clearTrackSourceOnly` operation is unchanged.
- No Internal Bounce, OfflineAudioContext, physical-tape extraction, SPLICE extraction, second playback algorithm, or recorder change.

## Changed production files relative to RC180bn
- `fourtrack-wireframe.js`
- `index.html`
- `style.css`

## Automated validation
- Available executable unit suite: 552 passed, 0 failed, including 6 new `rc180bo-shared-dsp-clear.test.js` tests.
- Existing executable baseline: 546 tests; new: 6 tests.
- Version-identity, live-call-signature, and CLEAR confirmation contract tests updated in existing unit files to reflect explicitly authorised changes.

## Validation exceptions
- RC180bc historical comparison — NOT EXECUTED: REQUIRED HISTORICAL FIXTURE UNAVAILABLE. The original historical comparison assertion remains unchanged; this named test was excluded from the executable suite.
- Browser regression suite — NOT EXECUTED: REQUIRED PLAYWRIGHT TEST ENVIRONMENT UNAVAILABLE.
- Neither exception represents a demonstrated application failure. Windows UAT is mandatory before RC180bo becomes authoritative and before any physical-tape/offline render stage.

## Windows UAT checklist
1. Play, pause, stop; listen for altered sound, timing, glitches, clicks and pops.
2. FILTER neutral, LP extreme, HP extreme, continuous sweep; compare with RC180bn.
3. TILT EQ centre, both extremes and intermediate positions; compare tone.
4. Mono PAN centre, full left and full right.
5. True-stereo BALANCE centre and both sides; ensure independent L/R preserved.
6. Source Gain unity, attenuation and boost; confirm no double gain.
7. LEVEL fader and MUTE/SOLO; check low and high positions.
8. Automatron Auto Mix LEVEL/PAN/FILTER, manual override and resume.
9. Rotation normal, ALL, RND and gated silence.
10. REV, half speed and Focus/Relax/Sleep.
11. Fixed Loop and Polyloop with differing physical loop lengths.
12. Record several short clips while monitoring; check clean PCM, clicks/pops and playback.
13. Games quick smoke test; AUX ownership unchanged.
14. CLEAR populated track: modal displays correct track number; CANCEL preserves track; CLEAR removes only selected source and preserves established tape/settings semantics.
