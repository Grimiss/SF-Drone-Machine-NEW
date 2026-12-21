# RC180bm — ROTATION DECISION / OWNERSHIP EXTRACTION

Status: **ACCEPTED DEVELOPMENT BASELINE BY USER DECISION** (2026-10-16).
Rollback: **RC180bl remains preserved, unchanged, until RC180bm passes Windows UAT.**

## Scope
Extracted authoritative `advanceRotationState()` from the live transport Rotation advancement path. The live path invokes the same helper; disposable state can be supplied independently with injected randomness and persistence callback. This checkpoint contains no Internal Bounce implementation and no Automatron ownership work. Protected recording, stereo, Games, Efexascope, Source Edit, SPLICE and transport-clock architecture are not part of this change.

## Production differences versus RC180bl
- `fourtrack-wireframe.js` — narrowly scoped Rotation decision/ownership extraction.
- `index.html` — RC180bm page title and visible build label.

Existing unit-test harnesses and structural version expectations were adapted without weakening their protected functional scenarios. `tests/unit/rc180bm-rotation-ownership.test.js` adds six focused ownership/isolation tests.

## VALIDATION EXCEPTIONS
1. **RC180bc historical comparison — NOT EXECUTED: REQUIRED HISTORICAL FIXTURE UNAVAILABLE.** The exact `Sound_Factory_RC180bc_Corrected_Version_Label.zip` is unavailable. No other RC180bc archive was substituted; the historical assertion remains intact. This is unavailable evidence, **not a demonstrated application failure**.
2. **Browser regression suite — NOT EXECUTED: REQUIRED PLAYWRIGHT TEST ENVIRONMENT UNAVAILABLE.** The declared `@playwright/test` 1.55.1 could not be installed because npm registry DNS lookup returned `EAI_AGAIN`. Existing four browser tests were not modified. This is unavailable evidence, **not a demonstrated application failure**.

Browser regression and Windows UAT are **deferred validation requirements**. Do not claim either has passed.

## Acceptance basis
Available original unit regression tests: 529 passed, 0 failed; 1 historical comparison not executed. New Rotation ownership tests: 6 passed, 0 failed. Total executable unit tests: 535 passed, 0 failed. Static comparison identified no Rotation/RND behavioural regression; no live browser/audio equivalence certification is claimed. User explicitly authorised acceptance with the above exceptions.

## Next gate
Windows UAT and browser regression in an environment with Playwright test runner available. Keep RC180bl intact as rollback until Windows UAT passes. Do not treat acceptance as approval for Automatron ownership or Internal Bounce.
