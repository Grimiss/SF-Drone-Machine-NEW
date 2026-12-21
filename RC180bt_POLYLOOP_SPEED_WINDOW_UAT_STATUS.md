# RC180bt — POLYLOOP SPEED / SOURCE-RELATIVE WINDOW UAT

**Corrective RC180bt UAT checkpoint (not yet user-accepted).**

## Changes
- Fixed Loop retains fixed physical revolution.
- Polyloop effective audible revolution derives from base tape and effective FRS × ½ SPEED.
- Effective physical Polyloop window capped at 120s without discarding preserved source or stretch-derived audio.
- Separate `physicalWindowStart` source-relative coordinate; draggable outlined physical window in Source Edit for material exceeding 120s.
- Source Edit sourceStart/sourceEnd are not rewritten by speed/window changes.
- Shared live/Bounce physical-preparation path uses the source-relative window, including REV.
- Tape Save/Load persists physicalWindowStart; local session persistence uses existing track state.
- TRIM TAPE aligned to left of STRETCH readout.
- Protected recorder, stop protocol, and pitch-preserving Time Stretch DSP unchanged.

## Automated results
847 passes / 855 total, 8 failures exactly matching missing historical-checkpoint ZIP fixture dependencies in RC180bs baseline. No new unexplained failures.
15 focused new window/speed regression tests; manual Windows/Edge UAT still required.

## Manual UAT priority
A. Polyloop 3–5s at Focus; ½ SPEED doubles duration and lowers pitch, switching off restores normal duration.
B. Relax/Sleep/½ SPEED combined speed; return to Focus without reposition.
C. Fixed Loop speed changes keep physical length fixed.
D. 90s source + ½ SPEED displays complete preserved material and movable max-120s physical window. Move to source-relative 30–90s, return to Focus: remains anchored at 30s and has about 60s revolution.
E. REV, Rotation Pattern and SPLICE at effective window boundary.
F. Save/Load restores source-relative window and speed state.
G. Internal Bounce uses same live playable physical window; test short and long window.

Note: automated checks are not a substitute for browser audio/interaction UAT.
