# RC180bi — EDIT source orientation and audible indicator

Authoritative base: RC180bh. Base archive integrity PASS; 499 Node unit tests passed, 0 failed.

The stationary EDIT waveform and source controls now remain in original source orientation with REV either off or on. Both inline and full EDIT play indicators map existing physical track position to the original PCM sample actually read from the occupied portion of `physicalPlaybackBuffer()`. The mapping uses the existing selected START/END, effective track speed, per-track physical loop length, and the same sample-count rounding as playback. During genuine blank physical tape the indicators are hidden. REV may remap the indicator immediately, matching the already existing audio remap.

Production changes: `fourtrack-wireframe.js` (EDIT-only waveform branch, EDIT source geometry/drag handling, EDIT play indicator and one visual mapping helper); `index.html` (version only). `style.css` unchanged. No modifications to normal TAPE VIEW moving raster/offset, `transportSnapshot()`, physical tape clock, `physicalPlaybackBuffer()`, AudioBufferSourceNode, recorder, AudioWorklet, saved START/END semantics or fade DSP.

Legacy tests intentionally revised: RC180n assertions requiring a REV-mirrored EDIT waveform and mirrored handles, RC180bg assertion for mirrored EDIT-only waveform, and RC180bh assertions requiring raw physical tape percentage. Replacement tests assert stable original source orientation, audible source mapping and blank-tape hiding. Eight version-string assertions updated only for RC180bi. Six new executable numerical/source-protection tests added.

Final Node unit suite: 505 passed, 0 failed. JavaScript syntax check passed. Playwright browser regression: NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE. Real Windows audio/visual alignment and all UAT checks remain unverified.
