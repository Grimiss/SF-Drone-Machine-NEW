# SOUND FACTORY — MULTI-DELAY Six Independent Voices + Floating FX Lab — Windows UAT

Source: DREAM Damping/MIX100 UAT. The previous ZIP is unchanged and is the rollback build.

## Changes
- MULTI-DELAY now has six independent DelayNodes (50 ms to 8 s) per track, each with a saved base time, output level, base pan, stereo movement rate/depth/phase and enabled state.
- TIME scales independent base times; FEEDBACK recirculates a bounded, normalized sum; SPREAD scales pan and movement; MIX remains the existing module wet/dry.
- Six preset timings are irregular (0.12 / 0.34 / 0.75 / 1.4 / 2.8 / 5.2 seconds at the original 42% TIME).
- Existing four-slider UI remains unchanged. Individual controls are internal state in this release; the six-ball editor is NOT included.
- Legacy tapes without an individual delay array receive six approximate original-delay timings and stationary stereo settings. Saved individual settings are retained thereafter.
- FX Lab is non-modal: drag the window by its header to uncover and operate Drone Machine controls. Closing the editor still works normally; the overlay no longer captures outside clicks.

## Tests
- Unit tests: 1001 pass, 30 pre-existing failures, 0 added failures (1031 total).
- Targeted new tests: 4 pass (independent defaults/state, migration, four distinct six-delay graphs, floating window contract).
- JavaScript syntax: pass.
- Browser/Windows audio, prolonged playback, live drag, CPU and intermittent all-track silence: NOT verified here.

## Windows UAT
1. Extract all files. Run START_DREAM_TEST.bat from the extracted app folder, then open http://localhost:8000/.
2. Load a known tape. Enable FX LAB on a track, open EDIT, enable MULTI-DELAY (or AUDITION it).
3. Move TIME slowly from 0 to 100; check that echoes remain irregular, with the far echoes noticeably longer. Change FEEDBACK and SPREAD, verify no unexpected silence.
4. Play all four tracks with independent FX Labs and delays, including reverse/speed changes, for several minutes. Test saved tape and reload.
5. While the FX Lab editor is open, drag its title bar to one side, use accessible transport and track controls underneath, then close it.
6. Test older tapes (four-slider multi-delay state) and confirm playback.
7. If all four tracks become silent while transport still moves, stop UAT, note the last control changed, and check whether bypassing FX LAB restores audio. That intermittent pre-existing issue remains unresolved.

## Preservation
No cassette or Affinity asset, recording, transport, Global FX, Filtoscill, Delometer, or other FX Lab DSP file was changed. The DREAM reverb and FREEZE remain as before.
