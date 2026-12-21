# RC169g — Immediate Reverse + Armed Record-Level Faders

- REV now rebuilds only the selected track reader at the exact current physical head position and mirrors both the source offset and Polyloop loop region, so reverse audio takes effect immediately rather than waiting for the splice/loop boundary.
- When a track is armed, its existing track fader becomes that track's RECORD LEVEL control.
- Record level is a separate per-track state from playback level, so arming does not overwrite the normal mix level.
- The armed input meter is fed after the record-level gain, matching the level actually being recorded.
- During an active recording, moving the armed fader changes the record gain in real time.
- Disarming the track restores the fader display to the saved playback Track Level.
- Double-click sets whichever role is active (Record Level while armed, Track Level otherwise) to 50%.
