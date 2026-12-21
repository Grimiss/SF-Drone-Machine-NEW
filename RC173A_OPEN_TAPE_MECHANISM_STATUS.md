# RC173a — Open Tape Mechanism Restoration

## Root cause
The post-Codex mechanism mixed three disconnected visual systems:
- the splice was mapped as a straight horizontal `x` position rather than travelling around the actual closed tape path;
- reels/capstan used independent CSS keyframe animations with fixed durations rather than physical tape distance;
- reel direction was guessed from transport/track REV state instead of signed physical transport movement.

That allowed the outline/splice to suggest motion while the mechanical parts did not remain physically coherent.

## Repair
- Kept the RC166+ transport clock authoritative.
- Added visual-only accumulated signed physical travel inside `transportSnapshot()`; it does not alter audio position/timing.
- Reel angle, tape texture offset, capstan/pinch reference marks and splice position now derive from the same physical travel/state.
- Blue splice now uses the actual SVG closed-loop path via `getPointAtLength()`.
- Reels use distance-derived SVG rotation, not CSS keyframes.
- Capstan/pinch reference marks are distance-derived; pinch engagement remains local visual behaviour.
- Fixed-loop reel spacing/path geometry still responds to 5/10/15/30/45/60/90/120 s and custom, with 10 s default.
- Per-track REV does not falsely reverse the shared physical tape mechanism; only signed physical transport motion does.
- No audio DSP, recording, Track-O-View, mixer or layout geometry was redesigned.

## Manual visual checks still required
Browser rendering should be checked for PLAY, PAUSE, STOP, REW, FFWD, FRS, Speed Mod, Scrub, REC/SOS, short/long loop geometry and long-running drift.
