# RC180ap — Stable waveform scroll correction

Starting checkpoint: RC180ao (RC180an → RC180am splice prototype → RC180ae).

Change: render each Track-O-View waveform into a cached, tape-relative raster; repaint two wrapped copies of that same raster at an integer-independent scrolling offset as the transport position advances. Forward play scrolls the waveform right-to-left past the stationary head. No PCM peaks are reselected during playback; source-window, physical loop and track colour handling are preserved. REV inherits signed transport phase movement. EDIT remains a full-source display. All four CLEAR controls remain after EDIT.

Files changed: fourtrack-wireframe.js; index.html (checkpoint label); tests/unit/rc180ao-wave-clear.test.js (regression test); five existing checkpoint-label test assertions. Added this report.

No recording engine, AudioWorklet, PCM writer, playback DSP, splice DSP, REV/FRS, loop, or clear semantics changed. Manual Windows visual UAT required to verify perceptual smoothness and direction.

Unit tests: 407 passed, 0 failed. Testing performed with Node unit runner, not Windows audio hardware.
