# RC180i — AUD-F1 Live Loop-Region Consistency

Baseline: RC180h. Original RC180h archive untouched.

Changes:
- Controlled live reader replacement for loop length and Fixed/Poly mode edits and Track-O-View bounds; gain crossfade, old reader disposal.
- Polyloop phase-to-audio-buffer absolute loop start mapping corrected (including mirrored reverse region).
- Per-track edits update only their reader while Fixed/global changes refresh all affected readers.
- Region edits blocked during active/paused recording, wind, scrub; existing recording engine not changed.
- PAUSED preserved by sync after edits.
- Physical tape clock remains authoritative; no PCM or tape-library migration.

Modified: fourtrack-wireframe.js; index.html; tests/unit/aud-f1-loop-region.test.js (new); this report (new).

Testing: 254/254 node unit tests pass (240 existing + 14 new). node --check passed. ZIP integrity checked. Tests use mocked reader integration/source contracts, not audible Web Audio.

Limitations/manual UAT:
- No live browser, audio-interface or actual acoustic glitch testing.
- Web Audio loops cannot extend beyond recorded buffer duration; check shorter-than-selected recordings and existing semantics.
- Test rapid slider dragging during PLAY and buffer processing time; monitor for clicks, brief overlaps and clock drift.
- Verify recorded SOS and reverse regions and monitor aux/effect tails while transitioning.
- Tape library, CUSTOM and Track-O-View destructive edits remain outside scope.
