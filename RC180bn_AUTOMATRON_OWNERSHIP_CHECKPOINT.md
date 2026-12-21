# RC180bn — AUTOMATRON DISPOSABLE-STATE OWNERSHIP

Accepted baseline: RC180bm — ROTATION DECISION / OWNERSHIP EXTRACTION. RC180bm remains rollback until Windows UAT accepts RC180bn.

## Scope
- `auto-mix-engine.js`: adds `createDisposableAutoMixOwner()` factory. It instantiates the same authoritative `AutoMixEngine` with independently copied four-track parameter state, settings, eligibility and read-only reservation snapshot, and disposable-only parameter writes. No changes to live Auto Mix constructor, engine algorithm, timing, randomness, manual override, Games ownership or persistence.
- `fourtrack-wireframe.js`: narrow normal Track-O-View REV visual sample index correction. The previous reverse fade index counted backward from the source window's *start* and incorrectly discarded valid reverse samples when the source was longer than the physical tape window. It now counts backward from `bounds.end`, matching the existing reverse raster sampling window. Authoritative PCM, audio REV reader, Source Edit, stereo classification, Rotation and tape clock remain untouched.
- `index.html`: page title and build label RC180bn.
- Existing version-identity and two reverse-waveform source-shape tests updated to preserve the same contracts against the corrected implementation. New disposable-owner and REV regression tests added.

## Validation
- Executable unit suite: 546 passed, 0 failed. This comprises 529 previously executable original tests, 6 RC180bm Rotation ownership tests, and 11 new RC180bn tests (8 disposable owner + 3 REV).
- RC180bc historical comparison: NOT EXECUTED — REQUIRED HISTORICAL FIXTURE UNAVAILABLE. The original historical comparison assertion is retained unmodified.
- Browser regression: NOT EXECUTED — REQUIRED PLAYWRIGHT TEST ENVIRONMENT UNAVAILABLE. Do not represent as passing.
- Windows UAT is required before promoting RC180bn to authoritative baseline.
- No Internal Bounce implementation, audio render, second Automatron, second Drone Machine, Auto FX or Games/Efexascope refactor.

## Windows UAT checklist
- [ ] Page title and build label both show RC180bn.
- [ ] Import or record audio; confirm forward playback and normal waveform are unchanged.
- [ ] With source longer than the tape loop, toggle REV ON; audio plays backward and normal Track-O-View waveform remains visible.
- [ ] Toggle REV OFF; waveform remains visible and forward playback resumes.
- [ ] Repeat with mono and true-stereo material, and with selected source start/end windows.
- [ ] Open/close Source Edit and adjust Source Gain; verify source waveform and sound remain correct.
- [ ] Verify fixed and Polyloop, Rotation ALL/RND, FRS and half speed are unchanged.
- [ ] Verify live Auto Mix LOW/MED/HIGH, eligibility, manual override and resume, pan/filter/level/AUX, Games AUX reservation and Save/Load remain unchanged.
- [ ] Confirm no Internal Bounce UI or processing has appeared.
