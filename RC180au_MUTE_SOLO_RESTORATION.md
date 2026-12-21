# RC180au — MUTE/SOLO regression correction

- Derived from `Sound_Factory_RC180at_Clean_Build_Label.zip`, a direct RC180as successor; RC180as and RC180at remain untouched.
- Recovered the precise MUTE correction in RC180ai, also retained in RC180al.
- Root cause: existing playing track continued through the same gain node after MUTE's state change; the old MUTE handler called the monitoring reconciliation routine, which did not stop or mute a node already running. SOLO rebuilt the playback graph and incidentally applied MUTE.
- Only the RC180ai MUTE button handler was transplanted. On MUTE, the current playback gain is scheduled to zero (8 ms time constant); on UNMUTE, it returns to the stored track LEVEL. If no node is playing, existing safe track-start logic is used. The SOLO handler is unchanged.
- Production changes: `fourtrack-wireframe.js` muteBtn handler (single existing long line); `index.html` build/version text only. Unit-test version string updates and `tests/unit/rc180au-mute-solo-restoration.test.js` added. This report added.
- RC180at locked ARM/SOS controls, current recording writer, tape clock, splice, WAV import, Source Gain, and Track-O-View are unchanged. Hot ARM/Hot SOS remain deferred.
- Baseline suite: 423/423. Post-change unit suite: 427/427. No real Windows audio-interface MUTE/SOLO listening test was possible; manual UAT required.
- Windows UAT: fresh launch/load four playable tracks, press MUTE before ever using SOLO. Repeat independently across TRK1–4. Check unmute, SOLO then MUTE, MUTE then SOLO, multiple mutes and release of solo, Auto Mix, and Save/Load state. Verify current recording still works and ARM/SOS remain locked during REC.
