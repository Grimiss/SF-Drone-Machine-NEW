# Sound Factory RC180bj — Live EDIT Waveform Representation

Authoritative baseline: RC180bi. ZIP integrity PASS; title and visible label verified. Baseline Node suite: 505 passed, 0 failed.

## Changes
- `fourtrack-wireframe.js`: Added `drawInlineEditedSourceWave()` and a WeakMap raster cache. `drawInlineSourceEditor()` calls the new preview renderer instead of the generic unedited source renderer.
- `index.html`: Page title and visible build label changed to RC180bj.
- New `tests/unit/rc180bj-live-edit-preview.test.js`: six focused source-level tests.
- Seven existing unit tests: only pinned RC180bi build labels updated to RC180bj; behavioural assertions retained.

The preview retains full source positions; dims excluded material to 25% opacity; applies Source Gain and Fade In/Out curve scaling to selected waveform; uses the existing EDIT redraw path for drag/undo/redo and caches by edit settings. It does not mutate source PCM.

Protected systems unchanged: RC180bi blue audible-source play indicator, EDIT source orientation, normal TAPE VIEW REV renderer, audio/physicalPlaybackBuffer, transportSnapshot, recording/AudioWorklet, stored source edit semantics, fade DSP, mixer and Automatron.

Final executable suite: 511 passed, 0 failed. Playwright browser regression: NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE. Windows visual/audio UAT pending; code-level tests do not prove actual browser interaction or audio alignment.
