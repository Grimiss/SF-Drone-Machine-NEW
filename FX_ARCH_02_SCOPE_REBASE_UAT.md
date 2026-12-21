# FX-ARCH-02 — Global Scope Moulding and Fader Rebase UAT
Rollback: Drone_Machine_FX_ARCH_02_Global_Scope_Refinement_UAT.zip.
- One rounded stepped boundary, with recessed-style outline and existing machine background; remove independent raised Effects Scope housing.
- Manual global fader input rebases its modulation at the current XY position; pointer dragging temporarily holds the selected parameter, release resumes modulation. Scope participation toggles remain authoritative; game-owned overrides retain their prior behaviour.
- Initialize infinite-flight timing on release. Avoid repeatedly overwriting frozen motion velocity.
- Files changed: efexascope-engine.js, fourtrack-wireframe.js, fx-inserts-stage1.css; new tests/unit/fx-scope-rebase.test.js.
- Full suite: 1147 tests, 1110 pass, 37 fail. Previous: 1145 tests, 1108 pass, 37 fail. Failure names unchanged. Targeted scope suite: 12/12.
- Browser local navigation blocked by administrator. Visual geometry, pointer interaction and audible modulation require Windows UAT. No effect DSP algorithms changed.
