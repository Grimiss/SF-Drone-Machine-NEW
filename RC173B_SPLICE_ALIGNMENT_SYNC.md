# RC173b — Physical Splice Alignment + Track-O-View Sync

- Corrected the blue physical splice so it is drawn tangent to the tape path, not perpendicular to it.
- Shortened the blue splice segment and matched it to the tape stroke width so it reads as a splice in the tape itself.
- Anchored physical loop phase 0 to the point where the tape crosses the physical PLAY head.
- Track-O-View already treats loop phase 0 as the splice crossing its stationary playhead; the physical mechanism now uses the same convention.
- The physical splice continues around the complete SVG loop from the authoritative physical tape position.
- PLAY/PAUSE/STOP/REW/FFWD/FRS/Speed Mod/Scrub remain driven by the existing transport. No audio clock or Track-O-View logic was changed.
- Reel, capstan/pinch, tape-path geometry, DSP, recording and UI geometry are otherwise unchanged.
