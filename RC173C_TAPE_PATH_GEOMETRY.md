# RC173c — Open Tape Path Geometry Correction

## Cause of the previous strange geometry
RC173b still inherited the post-Codex path shape: a rounded perimeter-like loop built from broad decorative Bézier curves. Although RC173a/RC173b correctly tied motion, reel rotation and splice phase to the physical transport, the drawn tape itself did not read as a tape threaded through the hardware.

## Geometry repair
- Replaced only the visible closed-path geometry.
- The revised path is parametric from the current reel centres.
- It now reads as:
  LEFT REEL lower tangent → lower head/transport run → RIGHT REEL lower tangent → outside right-reel half-wrap → straight upper return → outside left-reel half-wrap.
- The lower run passes the existing Record/Play head faces and bends gently beneath the capstan/pinch area.
- Reel centres, reel animation, transport animation and panel geometry were not changed.
- Shorter/longer loop settings still move the reels inward/outward; path tangent/contact points are recalculated from those current centres.
- The rendered path length is visual only and does not alter audio/loop duration.

## RC173b phase/sync protection
- The RC173b normalized loop-phase convention is unchanged.
- Phase zero remains the physical PLAY-head crossing / Track-O-View splice crossing.
- The revised path merely remaps the same authoritative phase to distance along the new SVG path.
- Blue splice remains tangent to the tape.

## Regression scope
No audio, transport timing, PCM recording, SOS, Track-O-View, Scrub, DSP, mixer, AUX, Master or surrounding UI geometry was changed.

## Manual visual verification still required
Check default, 5 s and 120 s geometry in-browser; watch one complete splice circulation; compare physical PLAY-head crossing against Track-O-View; inspect PLAY/PAUSE/STOP/REW/FFWD/Scrub visually.
