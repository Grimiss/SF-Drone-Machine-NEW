GRIMISS SOUND FACTORY — DREAM REVERB COLOUR / DAMP RESPONSE UAT
Status: unaccepted Windows UAT follow-up to DREAM Reverb + FREEZE.

Change scope:
- fxlab-phase1.js: Added a wet-only high shelf and wet-only low-pass after the Dattorro AudioWorklet reverb and before its existing module wet bus.
- COLOUR maps 0–100 to a high-frequency shelf from -15 dB to +8 dB around 2400 Hz; input bandwidth also follows COLOUR.
- DAMP maps 0–100 to a wet-tail low-pass from 18 kHz down to 1.3 kHz; the Dattorro internal tank damping is remapped from 0.035 to 0.855.
- Both AudioParam paths use smoothing. This enables changes to already-existing tails and to FREEZE sound without touching reverb memory.
- Reverb SIZE, MIX, FREEZE, underlying worklet, all other effects, Global FX convolution, recording, cassette artwork/geometry and all media assets are unchanged.
- The four-comb fallback remains unchanged; the upgraded tone stage is used by the DREAM path only.
- tests/unit/dream-dattorro-worklet.test.js: Added audible-range topology assertions for shelf/cutoff mapping.

Windows listening instructions:
1. Extract the ZIP completely; launch START_DREAM_TEST.bat from the app folder.
2. Load or record a loop. PLAY it; open FX LAB; AUDITION REVERB.
3. Verify the engine diagnostic says DREAM DATTORRO, not FOUR-COMB FALLBACK.
4. Set SIZE around 75–90 and MIX 80–100. Listen to COLOUR at 0 vs 100 with DAMP at 0. The reverberated highs should change clearly.
5. Set COLOUR to 80–100 and move DAMP from 0 to 100. The wet tail should become significantly darker at high DAMP.
6. Engage FREEZE on a sustained tail and repeat steps 4–5 to verify the current frozen sound responds.
7. Ensure there are no clicks, unexpected level surges, or altered recorded audio. Check TRK1–4 separately.

Limitations: Source/node tests cannot establish real Windows audible quality, hardware latency or sustained CPU usage. The pre-existing 30 unit-test failures are not fixed in this tone-focused pass.
Rollback: use the original Drone_Machine_DREAM_Reverb_Freeze_UAT.zip or protected STAB-01 archive; neither is modified.
