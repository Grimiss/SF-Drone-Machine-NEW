# RC180am splice prototype — concise Windows audition

**This is built from RC180ae, not RC180al.** Use disposable tape. Prototype is disabled by default; existing splice controls continue as in RC180ae until you enable audition mode. Do not use this for diagnosing the newer RC180al recording clicks.

1. Open `index.html` in Edge as usual. Open F12 → Console and enter:
   `await SFSplicePrototype.set({length:40,character:0,mix:0,lengthMode:'physical'})`
2. Use a **known-good previously loaded tape**, preferably one with an obvious join. Keep the physical SPLICE enabled. If testing Polyloop, enable the relevant track's splice switch.
3. Audition CLEAN at LENGTH 2, 25, 75, 150 ms by entering, for example, `await SFSplicePrototype.set({length:75})`. Listen separately for click removal and for audible tonal smearing.
4. With LENGTH 75, compare CHARACTER 0, 25, 50, 75, 100 and MIX 0, 25, 50, 75, 100: `await SFSplicePrototype.set({character:75,mix:100})`. For each, note **unwanted digital clicks versus intentional rough splice sounds**.
5. Compare LENGTH mode `physical` and `audible`, including FOCUS/RELAX/SLEEP and per-track ½ SPEED. Try REV. Test bass/drone (40–80 Hz), pads, voice, percussive attacks and mono/stereo tracks.
6. Test a 10s filled loop and a 30s loop with 10s audio + 20s blank. The blank gap must stay blank and the physical revolution duration must not change; listen through repeated revolutions.
7. To revert to untouched RC180ae sound, enter `await SFSplicePrototype.disable()`; to inspect current prototype control values, `SFSplicePrototype.get()`.

**Audition state is temporary**, not saved. Track-O-View geometry and UI are unchanged. Send notes on desired LENGTH and CHARACTER behaviour before any final product UI work.
