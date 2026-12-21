# RC196 — Stage 3: global Sound Factory hardware settings

Development checkpoint, not a validated UAT release. Based on recovered unfinished RC195, which remains unmodified; RC193 and RC194 remain earlier checkpoints.

## What's implemented
- AUDIO & MIDI button in the right-hand Sound Factory navigation.
- Browser audio-input enumeration and explicit permission/probe action; selected device is requested with an exact device ID (system default is also supported).
- 1–32 configurable mono inputs; ordered stereo matrix supports arbitrary distinct left/right channels, including reversed and non-consecutive pairs. Per-device configuration is persisted in `sound-factory.hardware.v1` in localStorage. The browser-reported channel count is shown separately from the configured count.
- Configured hardware choices feed tape recording and the Track 9 routing API; actual exposed channels are validated before connecting/recording. Existing source references are not silently changed when unavailable. Hardware changes are blocked while tape is armed/recording or live monitoring is enabled.
- Global MIDI device enumeration and selection (all inputs or a specific device), with hosted mikroSEQ following the global device selection while retaining its own channel configuration. Changing selection releases notes/controllers belonging to excluded devices through existing disconnect handling. Existing standalone MIDI behaviour remains separate. Universal input router, MIDI Learn/Map and global transport are later stages.
- The settings model is reusable by future Sound Factory apps on the same origin; other standalone apps are not yet integrated with it.

## Verification
- Recovered RC195: 1,129 passes / 54 failures (1,183 tests).
- RC196: 1,135 passes / 54 failures (1,189 tests). Identical failing test names; six new tests pass. No claim that inherited failures are acceptable for release.
- Isolated Chromium inline preview: opened settings, added stereo 1+4, applied, checked persisted config and host hardware choices. No reported page errors in this check. Storage was emulated for the preview. No actual audio/MIDI hardware was connected or tested.
- mikroSEQ synth.js and instrument.js unchanged from RC195; rebuilt distribution with workflow-only global device preference bridge.

## Windows checks
1. Start using the existing START_DRONE_MACHINE.bat launcher. Open AUDIO & MIDI on the right.
2. Use DETECT / REFRESH AUDIO, grant permission, select the interface, configure its input count and stereo pairs, and apply. If the device reports fewer inputs than configured, only actually exposed inputs can be recorded. Repeat detection after selecting a different interface.
3. For a four-input interface select stereo 1+2 and 3+4; verify six configured source options. Try 1+4 and reverse 2+1. Reopen settings and confirm persistence.
4. CONNECT / REFRESH MIDI, choose a controller, apply, open mikroSEQ and check notes/controller messages on the selected channel. Confirm other devices no longer trigger it. Test device disconnect/reconnect and note release.
5. Check direct tape input selections and recording from each accessible hardware input. Do not select or change hardware while a tape track is armed or live monitoring is on.

## Inherited limitations
RC195's full-width geometry, fifth lower strip/Track 9 controls and MIDI panel placement were not completed. Track 9 routing API exists but its main-panel controls are not yet exposed. Complete and validate Stage 2 before cumulative UAT. This build retains that incomplete layout and its existing regression failures; the Stage 3 settings implementation does not fix those issues. Browser device/channel visibility depends on OS/driver/browser permissions; native ASIO multichannel access is not implemented. No global output routing, Stage 4 transport or Stage 5 universal MIDI mapping was implemented here.
