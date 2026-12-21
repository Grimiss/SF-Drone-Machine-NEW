# RC196B-FXP2 — embedded Multi-Delay V14 UAT

Baseline: user-supplied Drone_Machine_DM1649_RC196B_FXMD01_MultiDelay_V14_Pilot_UAT.zip. Original archive unchanged. The main RC196B version identity remains unchanged; P2 identifies this FX-specific UAT checkpoint.

## Changes
- Multi-Delay mounts directly in its rack slot, using the existing authoritative same-origin iframe bridge. Each slot has its own frame, and the rack retains its three equal columns, effect picker, bypass and reorder controls. No separate editor window. The rack panel scrolls when necessary at smaller heights.
- Gesture playback reads the live Ping Pong setting before the current forward leg reaches its endpoint. An already-running reverse leg completes continuously before a newly disabled Ping Pong setting takes effect. Smooth Return is selected at the next applicable Play transition; the original hold-during-Rest then glide behavior is retained. The existing Smooth Return logic already passes the new mid-cycle regression test. No restart or new audio automation clock.
- 16 equally spaced steps in one line; compact recorder and black recessed surrounds for the transport keys and step buttons. Responsive compact panel spacing keeps the knobs accessible. The recorder CSS uses shared class selectors where practical, but only the Multi-Delay panel is installed in this pilot. The remaining effect designs have not been ported.
- No DSP, effect catalogue, tape audio, session format, DSM9 or other instruments modified.

## Automated verification
- Baseline full unit suite: 1161 pass, 39 fail (1200 tests).
- P2 full unit suite: 1163 pass, 39 fail (1202 tests). The 39 failure names match the baseline exactly; no new failures. All seven pilot/P2 tests pass. New tests cover live Ping Pong activation/deactivation and Smooth Return activation during playback before a Rest.
- Isolated Chromium harness at 1686 x 896: inline placement, one-row step layout, keyboard parameter changes, bypass, gesture recording, active Rest LED, reorder, codec round-trip, restored state and two independent panels all pass, with no reported page JS errors. The test substitutes srcdoc for same-origin HTTP iframe navigation because HTTP is blocked by the environment. The production implementation retains its original local relative iframe URL.
- Existing Multi-Delay processor tested through the real rack controller in Chromium OfflineAudioContext. Feedback 80 produced tail RMS 0.0077572463 (1.05–2 seconds), feedback 0 produced zero tail. MIX 0 and bypass passed dry signal without echo in the measured interval. See verification/FXP2.
- Full Windows launch, actual HTTP iframe loading, audible live playback, physical drag/drop, scroll/touch and Windows file dialogs remain UAT checks. The full browser regression suite was not run. No claim of release readiness.

## Windows acceptance
1. Extract into a new folder. Back up existing tapes; local browser storage may be shared across builds. Launch with START_DRONE_MACHINE.bat as usual.
2. Open Track 3 FX rack, select MULTI-DELAY. Confirm the full panel is inside the slot, not a separate window. Check the 16-step row and recessed buttons. Scroll within the panel if needed to reach all knobs.
3. Record an XY gesture. Start playing. Enable Ping Pong during the forward leg; at its next endpoint the gesture should reverse, not wait another full forward repetition. Disable it mid-reverse; the reverse leg should complete and the next step should play forward only.
4. Disable Ping Pong, enable Smooth Return during a forward leg. The next Play step should begin with the smooth glide back to the start; if a Rest intervenes, hold the endpoint throughout the Rest first. Disable Smooth Return before the next applicable transition and verify the glide is omitted.
5. Test a second slot containing Multi-Delay; confirm independent gestures and parameters. Reorder slots, close/reopen the rack and save/reopen a new tape copy; confirm gestures follow the slots. Compare delay, feedback, mix and bypass by ear.
