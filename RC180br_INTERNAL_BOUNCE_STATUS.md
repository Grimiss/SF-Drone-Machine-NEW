# RC180br — Internal Bounce Windows/Edge UAT candidate

Starting baseline: accepted RC180bq Stage 6 consolidated. RC180bq remains authoritative rollback.

Implementation: compact Internal Bounce dialog beneath SCRUB; explicit destination and source membership; STOP-only isolated OfflineAudioContext rendering; stereo PCM validation; synchronous destination publication with rollback; Polyloop destination physical duration from rendered PCM; Fixed Loop retains shared clock; normal destination waveform/source, Save Tape and Load Tape paths reused. No recorder changes.

Automated unit regression: 899/899 PASS. JavaScript syntax: PASS.

Browser automation: not executed in this environment. Real Windows/Edge UAT required before promotion. The existing offline diagnostic remains available for independent proof.

Windows/Edge UAT:
1. STOP; open INTERNAL BOUNCE. Verify destination excluded from sources; invalid configuration disables BOUNCE; CANCEL changes nothing.
2. Record two Polyloop tracks of different durations; bounce both into a third track. Verify stereo, destination duration equals longest source, shorter source repeats, and sources remain unchanged.
3. Verify bounced destination waveform and PLAY/STOP, REV, FRS, half speed, Rotation, SPLICE, MUTE/SOLO and CLEAR.
4. SAVE TAPE then LOAD TAPE. Verify bounced stereo audio, independent loop duration and normal playback.
5. Replace an already-occupied destination; confirm the new result replaces its audio and old source does not return.
6. In Fixed Loop, bounce to an unused destination and verify shared Fixed Loop timing is preserved.
7. Confirm no unexpected clicks, pops, audio gaps, errors, or UI disruption.

Known limitation: mid-render cancellation is not supported; CANCEL is disabled during render to prevent incomplete publication.
