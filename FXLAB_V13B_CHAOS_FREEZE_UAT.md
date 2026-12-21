# FX Lab v1.3b — CHAOS / FREEZE revision

- Six balls start stationary on new sessions. Stored positions/velocities are respected when loading existing sessions.
- Drag-release throws one ball; moving balls transfer momentum to stationary balls via equal-mass collisions. No continuous friction.
- CHAOS launches all six balls with independent random direction and speed; repeat to re-launch.
- FREEZE suspends movement at current positions; UNFREEZE resumes previous velocities. Both states are per-track and persist with the session.
- REC, LIVE and recording-loop controls removed from the MULTI-DELAY module. Historic recording fields are retained in session normalization for backward compatibility but are no longer played.
- BALL SPEED, TIME, SPREAD, MIX and X=PAN / Y=FEEDBACK mapping are preserved. No delay DSP modifications.
- Windows UAT required: test stationary start with new session; collision transfer; CHAOS/FREEZE; reopening window; per-track separation; save/load; long audio stability. No Windows listening certification.
