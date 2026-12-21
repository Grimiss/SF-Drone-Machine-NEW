# TS31 — Cassette-Bay Mechanical Reconstruction — Windows Visual UAT

**NOT VISUALLY ACCEPTED.** TS30 is the untouched rollback/reference baseline.

## Geometry
- All approved reference cassette assets: 448 x 286 RGBA source canvases.
- Reel aperture axes in source-asset pixels: left (128.5,135.5); right (320.5,135.5).
- Measured with grayscale concentric-circle fitting on cassette pixels (per-family variation in detected radial circles; common geometry applied to all variants).
- Mechanical drive axes within the existing 420x190 tape SVG: (154,85), (266,85).
- Derived scale: 112/192 = 0.5833333333.
- Derived image origin: (154 - 128.5*scale, 85 - 135.5*scale).
- All shell, hubs, spindle/reel layers, heads, tape, capstan, pinch and fascia share one geometry transform in `visual/ts31-bay-mechanism.js`.

## Assets
- TS29 input assets remain unchanged.
- Ten TS31 shell PNGs and twenty independently rotatable reel-image layers are new.
- The same alpha aperture template is applied across C00-C09: 2 reel openings, 2 capstan-access holes, silver playback/record head access, black erase head access and pinch-roller lower access.
- Non-aperture source pixels retain their exact original RGBA values.

## Animation state ownership
- TS31 uses the existing `#tapeSvg.mechanismMoving/.mechanismPaused/.mechanismRecording` classes read-only for STOP/PLAY/RECORD.
- It reads each existing `#leftReel` / `#rightReel` visual rotation independently (these legacy nodes are visually hidden but remain authoritative transport visual outputs).
- Tape motion offset is read from the existing `#tapeMotionPath`; no new independent transport clock.
- STOP: both heads and pinch retracted; PLAY: silver playback/record head and pinch engaged, erase retracted; RECORD: both heads and pinch engaged.

## Source code changes relative to TS30
- `index.html`: replace TS30 style/script imports with TS31 equivalents only.
- New `visual/ts31-bay-mechanism.js` and `.css`.
- New `visual/ts31-mechanical-geometry.json` documentation/calibration model.
- New `visual/ts31-shell-00.png` through `ts31-shell-09.png`.
- New `visual/ts31-reel-00-0.png` through `ts31-reel-09-1.png`.
- New `tests/unit/ts31-mechanical.test.js` and this UAT note.
- All TS30 production files except `index.html` remain byte-for-byte unchanged, including audio/DSP/recorder.
- Superseded TS29 and TS30 visual files retained in archive for rollback, but no longer imported by `index.html`.

## Validation
- 958 passing unit tests including 8 additional TS31 unit tests; same 12 non-TS31 baseline failures as TS30.
- Static RGBA verification: all 10 sets have identical common transparency apertures, non-aperture pixels unchanged.
- JavaScript syntax checked.
- Browser/Edge rendering and live audio not verified due to local visual browser policy.

## Windows/Edge UAT
1. STOP: cassette aligns with both reel drives; no visible old cassette, brown curve, duplicate fascia or chopped edges.
2. PLAY: silver head up, erase head down, pinch up; capstan through hole, cassette reels turn and tape moves.
3. RECORD: silver and black heads up, pinch up, reel/tape motion.
4. Change C00, C01, C03, C04, C06, C07, C09: physical placement and openings unchanged.
5. Tape Rack and accepted lid unchanged. EJECT / CLOSE RACK and double-click to close still work.
