# RC180an — Windows / Edge Clean WAV Import Listening Checklist

1. Open `index.html` in Edge (same setup used for previous Sound Factory UAT). Press **STOP**.
2. Set Fixed Loop to **10 seconds**. Click **IMPORT WAV**, enter `1`, choose a known-clean **10-second mono WAV** exported from REAPER. Confirm success.
3. Press PLAY. Listen to several repetitions; compare splice disabled vs enabled, for example in F12 Console:
   `await SFSplicePrototype.set({length:75,character:0,mix:0,lengthMode:'physical'})`
   For ROUGH / WET, try `await SFSplicePrototype.set({length:75,character:75,mix:100,lengthMode:'physical'})`.
4. Test a **10-second WAV on a 30-second loop**: 10 seconds of source, followed by 20 seconds of genuine blank tape; splice stays at the physical 30-second join.
5. Test stereo WAV and confirm distinct L/R information; optionally try WAV longer than the physical loop, REV, Polyloop, FOCUS/RELAX/SLEEP, ½ SPEED, Scrub and Rotation Patterns.
6. Verify replacing an occupied track asks permission, CANCEL preserves the old material, and the other three tracks are unaffected.
7. Try REAPER's 16-bit PCM, 24-bit PCM and 32-bit float WAVs in Edge, and a WAV at another sample rate; note any decoding rejection.
8. Optionally **SAVE TAPE**, then **LOAD TAPE** to confirm the imported source returns. **Warning:** SAVE TAPE still overwrites the single existing browser tape slot.

**Audition question:** Is the imported source clean *between* splices, and what precisely happens *at* the single physical splice? Recording-pop issues are outside this branch.
