# RC161 Expansion Module — Functional Status

## FULLY WORKING
- Mic Sim ON/OFF + Mic Character (existing per-track non-destructive DSP)
- Speaker Sim ON/OFF + Speaker Character (existing per-track non-destructive DSP)
- Record Mode ONE PASS / CONTINUOUS (existing recording pass state/behaviour)
- Erase Head OFF / MASKED / ON + Erase Position (existing playback processing)
- Ramp OFF / SHORT / LONG (existing playback ramp behaviour)
- Tempo/BPM, Count-In Bars, 4/4–3/4 meter, Metronome Volume (existing metronome/count-in state/engine)
- Splice ON/OFF, 45°/90°, Quality, Mix (existing splice processing)
- Expansion/Main navigation shares one 4-track state and does not reset transport

## RESTORED FROM EXISTING CODE
- TAP tempo (legacy calculation reconnected to current `state.tos.bpm`)
- ENTER TEMPO (direct BPM entry reconnected to current metronome state)
- Hidden Mic/Speaker Sim controls restored as Expansion hardware controls
- Hidden Recording Mode / Erase Head / Ramp / Splice controls restored as Expansion hardware controls

## UI/STATE RESTORED BUT FUNCTION STILL PARTIAL
- Per-track LOOP / 4× / RND: selector/state restored. Current runtime only has normal loop playback; every-fourth/random trigger engines are not currently active.
- Per-track X-FADE 1/2/3: selector/state and tape save/load state restored; audible crossfade engine is not currently active.
- SCRUB REC and SCRUB MIX: state controls restored; mature non-destructive scrub-layer capture/mix engine remains in legacy code and is not connected to the current 4-track runtime.
- ERASE SCRUB is shown but deliberately disabled so the UI does not pretend to erase a scrub layer that the current runtime is not capturing.

## REQUIRES LATER IMPLEMENTATION
- Reconnect/generalise mature scrub-layer capture/erase/mix engine to four independent track buffers.
- Restore established every-fourth-loop and random-trigger playback behaviour for each 4-track channel.
- Restore the intended X-FADE 1/2/3 audible crossfade behaviours from a verified legacy implementation/spec rather than inventing replacements.
- CUSTOM loop length remains an incomplete Main Machine feature and is unchanged in RC161.
- Global LOOP ON/OFF compatibility state remains retained but intentionally has no Expansion control pending review.


RC162: Expansion-only layout refinement — Mic/Speaker Sim integrated into track strips; five-panel two-row layout; keyboard-safe E toggle added. Main 4-Track unchanged.
