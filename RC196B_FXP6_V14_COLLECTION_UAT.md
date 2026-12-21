# Drone Machine DM-1649 · RC196B FXP6 — V14 FX GUI collection

## Baseline and scope

The supplied FXP4a Rack Layout UAT ZIP and the saved original FXP4a ZIP have identical SHA-256 checksums (21635e38b0152e3f30cee2ea0eafa98ee512c2f3dccbfbfdd6c9ae166069a564). Both originals remain untouched. This is a separate Windows UAT build.

The approved FX_Lab_Gesture_LED_Sequencer_V14.html was used as the faceplate source. The previously approved embedded Multi-Delay JS and HTML are byte-for-byte unchanged. The other fifteen approved faces use their original V14 artwork, procedural CRT graphics, controls and 16-step gesture recorder, with compact rack-fit styling. Tabs in the prototype are hidden; the actual FX slot determines the selected face. All faceplate controls, XY position, speed, soften, freeze and recording are wired to the persistent rack controller, not the standalone prototype's mock state. Four slots stay in the same track FX rack. Main AUX controls and their existing editor retain their functional fallback layout. Tape Sat is a separate 17th effect ID and remains in its functional fallback editor because it has no separate approved V14 faceplate.

The FXP5 development patch already built on FXP4a was merged to make every V14 knob functional: Tape Sim TONE, Lo-Fi CASSETTE/VINYL, and host-owned gesture banks. The established optional neutral-default FXP5 extensions (Tape Sat COMP, Phaser/Flanger BLEND, Dream Verb FREEZE and Delometer CONDITION) remain available via compact controls where relevant. Compressor graphic uses measured gain reduction rather than artificial motion. FXP5 adds DSP features but does not replace the original FX algorithms or change the tape routing, slot IDs, portable tape codec, DSM9, or other instruments. The P4a Mix controls, four-slot routing, bypass and settings remain. There is no new external dependency or installation requirement.

## Checks

- Existing full suite before adding the new fixture: **1168 passed / 40 failed**, identical failed test names to FXP5's archived suite.
- Fifteen new Node DOM-fixture checks executed the real V14 panel scripts and host adapter against the actual rack state/controller; each verified all exposed parameters, bypass, XY axis control, speed/soften, 16 steps, record / play / pause. All 15 passed.
- Focused Multi-Delay, FXP5 and gesture tests plus all 15 faceplates: **34 passed / 0 failed**.
- Inline panel scripts and adapter passed JS syntax checks. The original Multi-Delay faceplate files and all non-FX source except version labels remained unchanged.
- Chromium executable was unavailable in the test environment. Real browser CSS/geometry, pointer behavior, full application launch, worklet loading and subjective listening are **not verified** here. See verification/FXP6 for test outputs and browser test script (attempt log records unavailable Chromium). No claim of production readiness.

## Windows UAT

1. Close the FXP4a local server/Powershell window. Extract the FXP6 ZIP into a **new folder**, not over FXP4a. Back up your tapes; the same localhost port means browser local storage is shared. Run START_DRONE_MACHINE.bat as usual; verify header says RC196B-FXP6.
2. Open a track FX Rack. Select four different effects and check each face fits its slot. Try 1920x1080 and 1366x768, checking scope, gesture recorder, faders, knobs and labels are fully accessible. The new faces should preserve their own colours and graphic identity.
3. Play a short tape loop. Select each effect, adjust every knob and verify audible response, MIX and bypass. Check Tape Sim TONE, Lo-Fi CASSETTE and VINYL, Compressor real gain reduction, and the optional new FXP5 controls. Dream Verb REVERB FREEZE is enabled only when the Dattorro worklet reports ready.
4. For each family, select an X/Y destination, drag or throw the reel, try speed/soften/freeze and record a short clip. Mark a Rest, choose Smooth Return, play it and verify the white active Rest LED. Watch for unexpected audio jumps or loss of motion.
5. Reorder effects, copy slots, close/reopen the rack and save/reopen an expendable .dmtape project; verify parameters and independent clip state survive. Try the approved Multi-Delay regression and compare with FXP4a.
6. Verify existing AUX send effects and Tape Sat still function. If anything is wrong, stop and return to the original FXP4a folder while reporting the effect name and behavior.

Do not overwrite production tapes during UAT. This is a separate candidate for testing before the FX Lab is extracted for use in the 3D Studio.
