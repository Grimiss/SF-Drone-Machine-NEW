# RC180m — Track-O-View Source Window

Baseline: RC180l. Narrow Track-O-View EDIT follow-up.

- EDIT displays the full original PCM waveform with a selected source window, darkened unused regions and draggable START/END handles. Drag the window body to reposition it without changing its length.
- Effective source window is limited by physical loop duration × FRS/track speed; original PCM is preserved. The current fixed or poly physical loop length and splice configuration are never modified by these EDIT controls.
- Existing sourceStart/sourceEnd per-track state and existing SAVE TAPE/main-state save paths are reused. No new persisted fields or session migrations.
- Only the edited track's playback reader is updated by the existing controlled reader replacement, when playing. Editing is blocked during active/paused recording by existing guard.
- Not included: pitch-preserving STRETCH, graphical fade curves, destructive editing.
- Automated: 308/308 node unit tests pass (301 existing checks with two obsolete expectations updated, seven targeted checks). JS syntax check passes. No live Web Audio/browser UI/audio-interface testing performed.
- Manual: verify handles/window drag, editing at half-speed / SLEEP, forward/reverse, fixed physical splice unmoved, separate Polyloop lengths, pause/record guard, tape save/reload and tails.
