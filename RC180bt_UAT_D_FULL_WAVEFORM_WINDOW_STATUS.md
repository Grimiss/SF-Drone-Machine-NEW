# RC180bt — UAT D Full Material / Movable 120s Window

Correction to the already accepted RC180bt Polyloop speed/window checkpoint.

- In per-track EDIT, long current-speed material now carries an explicit FULL MATERIAL duration readout over the complete source/material timeline.
- The current audible physical loop is shown as a contrasting, draggable cyan TAPE WINDOW, sized relative to the full material (for example, 120s within 180s occupies two-thirds of the selection).
- The window may be repositioned with pointer drag or Left/Right/Home/End keys. The position remains source-relative and is not written to Source Edit's sourceStart/sourceEnd.
- Original PCM, Time Stretch DSP, recorder, FRS, ½ SPEED, Fixed Loop and existing playback/bounce behaviour are unchanged.
- This is a UAT checkpoint, not yet manually accepted.

Automated suite: 849 PASS; 8 pre-existing historical ZIP fixture-dependent tests fail because those archives are unavailable; zero additional failures. The two focused visual/source-window tests pass. JavaScript syntax validation passed.

Manual UAT D: record/import about 90s in Polyloop, enable half speed, enter EDIT. Verify FULL MATERIAL about 180s, distinct 120s cyan window, and drag it from 0–120s to about 60–180s. Return to Focus and check that the source-relative anchor is preserved. Previously passed A/B/C/E/F/G are not to be repeated unless a regression is seen.
