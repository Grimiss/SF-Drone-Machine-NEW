# RC164 — User Preferences status

## Implemented
- USER PREFERENCES hardware panel below SCRUB PERFORMANCE within the existing Expansion replacement footprint.
- SAVE SETTINGS AS PREFERENCES opens a confirmation overlay; OVERWRITE persists and replaces the stored preference object; CANCEL writes nothing.
- Persistent, versioned preference object with graceful fallback for missing older fields.
- Startup precedence helper: restored session state (when supplied) > User Preferences > Factory Defaults.
- Normal RC164 startup uses User Preferences when present, otherwise Factory Defaults.
- Saved preference data includes configurable Main/Expansion defaults and excludes transport, tape position, ARM/record status, audio buffers, loop edits tied to recorded material, and captured scrub-performance data.
- LOAD TAPE architecture remains separate and unchanged.

## Preference fields included
- Fixed/Polyloop mode and default loop length.
- Per-track input, play mode, X-Fade, Mic/Speaker Sim enable and character.
- Count-In and Metronome defaults, BPM, bars, meter and click volume.
- Record mode, Erase Head mode/position and Ramp.
- Splice enable, angle, quality and mix.
- FRS, Speed Mod Override and Scrub Sensitivity.
- Tape Type/enable, Tape Character, Tape Condition/enable.
- Global Effects enable, per-effect enable/levels, intensity and speed override.
- Master tone, volume and mute.
- Scrub Mix configuration only (not captured scrub motion/state).

## Validation
- JavaScript syntax checks pass.
- HTML has no duplicate IDs.
- Existing mapped Expansion geometry outside the Scrub/Preferences split remains unchanged.
- Unit suite: 39/39 passing, including 6 new preference tests covering first use, exclusion of transient state, persistence/new-machine initialisation, overwrite, forward-compatible missing fields, and saved-session precedence.
- Existing browser-test command remains misconfigured (`playwright test` -> `unknown command 'test'`), so no automated browser run is claimed.

## Existing architecture limitation (not introduced by RC164)
The current 4-Track wireframe's visible SESSION button is still not connected to the separate legacy/session-store workflow. RC164 therefore implements and tests the preference/session precedence contract in the preference initialisation layer, but does not add or redesign SESSION / NEW SESSION UI in this preferences-only pass.
