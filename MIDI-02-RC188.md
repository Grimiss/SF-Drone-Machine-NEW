# RC188 — MIDI-02 shared floating editor / piano-roll refinement (UAT)
Reference: RC187 MIDI-01 foundation, accepted by the user after manual Track 5 UAT. RC187 archive remains unchanged.

## Implemented
- Track 5 MIDI button now opens one separate floating, resizable, draggable host-level piano-roll window. INST opens the original instrument and its embedded 16-step sequencer independently. The MIDI window is mounted in a host shadow root to isolate styling from the tape/FX panels; it does not require the instrument window to be visible. Closing it does not stop audio or recording. Source suspension hides both windows.
- Four selectable tabs with independent note documents, edit history and viewport state. Tracks 6–8 are explicitly EDIT ONLY until their instruments are installed; their playback and record controls are disabled. Editing or undoing their sequences never sends notes/configuration to Track 5. Existing Track 5 recording continues to its own document even when another tab is visible.
- Charcoal hardware-style editor, white/grey readable controls and white-on-dark native dropdown options; targeted native live-track source menu contrast correction. Mini piano keyboard labels every visible note, including sharps/octaves. Click Track 5 piano key for short audible preview (not recorded).
- 4/4 ruler, numbered bars, heavy bar lines, lighter beat/subdivision lines. Hosted loop length adjustable from 1–16 bars via numeric field or dragging green loop-end ruler. FIT LOOP and horizontal scrolling/zoom available. Loop begins at bar 1 when user sets its length; legacy stored loop values are not silently migrated. Shortening a loop leaves notes outside its boundary stored and dimmed; extending restores them. Resizing is disabled during live Track 5 recording.
- New note length independent of grid, defaults to 1/16. Draw one note per click; drag to extend a newly drawn note or use its right edge for resize. Other note lengths, move/resize/erase modes, duplicate, delete, velocity editing, undo/redo retained. CLEAR ALL clears only the selected document and UNDO restores it. Playback quantisation remains non-destructive; existing record/grid snap and raw timing behaviour preserved.
- Keyboard events from the host MIDI window are isolated from main tape transport. Existing LIVE/SEQ/MIDI arbitration and audio DSP remain unchanged. No tape, FX, mixer routing, hardware input routing, or new instrument engine changes.

## Code and architecture
- `mikroseq-host.js`: host portal lifecycle, track-indexed document access, MIDI window opening independent of instrument window.
- `instruments/mikroseq/src/midi-editor.js`: shared-window UI, selected-document versus live-document state separation, ruler/keyboard/grid, editing tools and UI lifecycle safeguards.
- `instruments/mikroseq/src/midi-editor.css`: charcoal style, ruler, tabs, native dropdown contrast. The standalone instrument also receives the editor visual and note-entry refinements; its original beat-based loop controls remain available.
- `ui-track-02.css`: targeted Track 5–8 input dropdown contrast.
- Regenerated the three bundled instrument HTML builds and manifest using the existing build script.
- `tests/unit/midi02-editor.test.js`: five new behavioural regression tests.

This is an intermediate shared-editor checkpoint. The editor DOM is hosted outside the instrument window, but its controller and Track 5's scheduler still use the existing mikroSEQ module. Track 5's original document remains authoritative, mirrored to the four-track host store. Future documents are editable in this session but do not yet have project persistence or instrument-specific lane maps. Existing Track 5 patch/tape persistence is unchanged. Central MIDI device routing, timestamped recording, complete four-document project save/load and main-transport/master-phase integration remain future stages. No changes were made to the audio-frame scheduler itself.

## Automated checks (performed)
- Actual RC187 archive rerun: 1125 pass / 1164 total, 39 failures.
- RC188: 1130 pass / 1169 total, 39 failures. The names and order of all 39 failed tests match the RC187 baseline exactly. All five new tests passed: whole-bar loop repeats, retained outside-loop notes, clear/release/undo, non-destructive quantisation, independent document state.
- Rebuilt generated instrument HTML and validated JavaScript syntax with the existing build tool.
- Isolated Chromium host+instrument harness using the actual RC188 editor, real mikroSEQ synthesis code and actual AudioContext (ScriptProcessor fallback). Browser navigation to the full application was blocked by environment policy, so the test used iframe srcdoc and inlined editor CSS, with test-only memory storage to replace unavailable opaque-origin localStorage. No changes to production code for the test. Verified separate window, bar field/ruler resize at 6/8/12 bars, fit loop, default 1/16, note resize/duplicate/clear/undo, quantisation, nonzero audio analyser output, live playback continuity during tab edits and closing, independent documents and undo, keyboard shortcut isolation, recording to Track 5 while viewing Track 8 using real synth note-on/off calls, source disable/enable and editor reopening. No page errors in this harness. This is not a full app, Windows hardware MIDI or AudioWorklet validation.

## Windows UAT
1. Extract RC188 into a fresh folder and launch as usual. Keep RC187 for rollback. Select mikroSEQ on Track 5; confirm readable dropdown menu and normal audio output.
2. MIDI opens independently of INST. Open INST separately, test dragging/resizing/closing the MIDI window, adjust synth settings during piano-roll playback. Verify original step sequencer and exclusive playback modes.
3. Set loop to 6, 8 and 12 bars using field and green ruler. Try FIT LOOP, zoom and horizontal scrolling. Verify playback wraps at selected boundary and bar lines are clear. Shorten/re-extend without losing notes.
4. Check labelled white and black piano keys; click to preview. Draw 1/16 notes, select a different new-note length, drag and resize, duplicate, delete, change velocity. Quantise to 1/8, then OFF/RAW. CLEAR ALL and UNDO.
5. Play Track 5, select tabs 6/7/8 and edit their independent documents. Confirm Track 5 continues; future tabs do not produce audio. Test editor keyboard controls without triggering tape transport.
6. Record from external MIDI keyboard and virtual instrument keyboard; test overdub, stopping and source switching. Close the MIDI editor while playing, then reopen. Check original SEQ, LIVE and MIDI modes.
7. Regression checks: track input routing, internal Track 5 recording onto tape, effects, tape transport, existing Track 5 project save/load. Test actual Windows AudioWorklet path and audio stability. Four-document project persistence and new instrument playback are not yet implemented.

Next recommended checkpoint: MIDI-03 — central MIDI input routing and recording/state integration, after review of RC188 UAT.
