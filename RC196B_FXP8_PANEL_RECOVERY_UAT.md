# RC196B FXP8 — V14 panel recovery candidate
Baseline: FXP7 consistency UAT. FXP7 is untouched.

The Windows screenshot shows the V14 Micro Delay and the old working fallback editors for Chorus, Phaser and Flanger. The fallback warning was previously overwritten by DSP status updates. This is corrected. The precise initial Windows exception is not known.
- All fifteen non-Multi-Delay V14 faceplates now have distinct offline documents; shared variants are selected before creating their recorder, including their original palettes and scope artwork. The approved Multi-Delay remains byte-identical.
- Diagnostic warnings survive status updates, indicate the actual initialisation error, and retain the useful fallback when the new editor cannot initialise. A post-ready drawing error does not replace a working editor.
- No changes to algorithms, parameters, project state, routing, AUX, or gesture engine. Tape Saturation (legacy 17th algorithm, no approved V14 faceplate) remains on its original editor.

Checks: targeted tests 33/33; all 15 faceplates exercise actual controller bindings and Canvas rendering using a Node DOM fixture. The three reported modulation effects have explicit selected names and glow palettes. Full unit suite 1189 passed / 39 failed; every failed test name matches the archived FXP6 historical failures, with the AUX soften failure resolved since FXP6. Actual Windows browser rendering, scaling and sound have not been verified. This is a UAT candidate, not an assertion that Windows startup is resolved.

Close the old local server and extract this ZIP into a separate folder. Run START_DRONE_MACHINE.bat; confirm RC196B-FXP8 in the header. Check Micro Delay, Chorus, Phaser, Flanger together. Chorus should have a turquoise CRT, Phaser amber, and Flanger lime green. Each should have its own branded faceplate and shared compact layout. Repeat with all sixteen faces. If any panel displays a V14 warning, please capture the warning and/or F12 Console error. Keep FXP7 and tape backups.
