# RC180bh — EDIT physical play position

Authoritative RC180bg baseline: 494 passed, 0 failed; archive integrity PASS.

Added a 1 px restrained blue play-position line to each inline EDIT lane. The active EDIT lane displays the line at wrapTapePosition(track.position, trackLoopLength)/trackLoopLength, with no REV-specific remapping. The existing updateTapeScopePositions/drawInlineSourceEditor cadence reads authoritative transport state, so STOP and PAUSE hold position and physical wrap returns to the left edge. Source shorter than physical tape does not affect indicator traversal. No new timer or transport state.

The pre-existing legacy tosEditor playhead retains its source-coordinate calculation; the actual inline EDIT interface gains the physical indicator. The normal RC180bg REV waveform implementation is unchanged.

Protected function source comparison: transportSnapshot, physicalPlaybackBuffer, startTrackRecording, stopTrackRecording, writePcmFrame, drawWaveToCanvas, drawTrackWave identical to RC180bg. AudioWorklet unchanged; Source Edit semantics unchanged.

Final complete Node tests: 499 passed, 0 failed (494 baseline + 5 focused). Browser Playwright NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE. Manual Windows UAT pending; do not promote to accepted baseline until confirmed.
