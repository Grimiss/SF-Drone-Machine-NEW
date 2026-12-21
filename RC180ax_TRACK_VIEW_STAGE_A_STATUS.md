# RC180ax — Track-O-View safe visual stage / architecture gate

Starting ZIP: Sound_Factory_RC180aw_Waveform_Alignment.zip (RC180av-derived visual branch). This is **NOT** accepted as a replacement for protected RC180at until Windows UAT. No recording code changed.

## Completed Stage A
- Visible direction arrow: opacity set to 0.60; size, geometry, SVG, position and direction unchanged.
- Four ROTATION PATTERN headings: confirmed present in source; font increased from 7px to 8.6px (23%).
- ALL/RND visual height/vertical alignment adjusted in existing row without changing 16-rotation timing or selectors.
- EDIT button toggles the selected inline editor and remains lit while active. Switching to another lane closes the previous. Removed each inline DONE button; obsolete hidden full-screen editor controls were deliberately left untouched for rollback.
- Existing SOURCE GAIN waveform height scaling was already present in RC180aw (`peak * 10^(dB/20)`), independently of mixer LEVEL; preserved rather than adding a duplicate renderer.
- Existing normal waveform renderer draws the selected source window into the existing physical tape raster, preserving an empty tail. No additional tape clock/visual timer or audio reader added. Source-window alignment after edit still requires targeted multi-track Windows UAT; not claimed newly fixed.

## Stage B architecture gate and deferred Stage C
- Physical source path `selectedSourceBounds` -> `physicalPlaybackBuffer` -> `loopProcessedBuffer` -> `splicePlaybackBufferPort` -> one looping reader, with blank tape if selected source is shorter than physical loop. Source duration is never used to shrink loop length.
- No installed/verified pitch-preserving time-stretch algorithm. Ordinary Web Audio resampling/playbackRate changes perceived pitch; this cannot meet the requirement. Do not add STRETCH controls until a suitable offline derived-buffer algorithm is designed and quality/audition tested.
- No existing source-envelope/cross-boundary overlap owner. The existing splice pass (including circular operations and CLEAN processing) is authoritative. A second overlap without proving ordering, circular/blank handling and exact-length semantics could introduce competing splice handling. Graphical Fade In/Out DSP and linked CROSSFADE were NOT implemented in this checkpoint. Do not imply that a graphical toggle exists.
- Specifically: 10 sec physical loop with 5 sec selected source remains 5 sec audio + 5 sec blank. No stretch, early repeat or auto-fill.

## Verification
Baseline: 433/433 unit tests. Final: 437/437 unit tests, 0 failures. JavaScript syntax checked. Browser runner unavailable (`playwright test`: `unknown command 'test'`). Manual Windows visual/audio UAT required.

## Exact implementation surface
- `fourtrack-wireframe.js`: inline EDIT toggle/active state only, no PCM writer, recorder, splice, tape clock or reader changes.
- `style.css`: 60% arrow opacity; rotation label/preset alignment; active EDIT styling.
- `index.html`: remove four inline DONE buttons and set RC180ax display label.
- `tests/unit/rc180ax-track-view-safe.test.js`: four new focused tests. Existing version-label test assertions updated only.

## Windows UAT
1. Arrow unchanged except subtler; four rotation headings present and larger, ALL/RND centred against selector row.
2. EDIT Track 1 on/off via same lit EDIT button; switch from Track 1 to Track 3; other lanes keep playing and no geometry changes.
3. Move START/END in inline Edit, confirm audible/visual alignment and blank area after selecting 5 sec on a 10-sec tape.
4. Move Source Gain -6/0/+6 dB: waveform height follows without shimmering; mixer LEVEL/Automatron level does not resize it.
5. Check direction, WAV import, CLEAR, MUTE/SOLO, REC/SOS/INPUT lock, Fixed/Polyloop, REV, FRS, half-speed and Save/Load.

STOP after Windows UAT. Stretch, fades and crossfade deferred at architecture gate, not represented as completed.
