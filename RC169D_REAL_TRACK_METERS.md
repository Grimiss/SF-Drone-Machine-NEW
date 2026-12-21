# RC169d — Real dual-purpose track meters

- Removed random channel-meter animation.
- ARM mode: each track meter reads its selected live input and uses yellow → orange → red.
- Playback/scrub/wind mode: each unarmed track meter reads the real post-track-level/pan signal immediately before the shared summing/rack input and uses green → amber → red.
- Arming a track opens/uses the input stream so the meter can respond before recording begins.
- Input selection changes rebuild that track input-meter route.
- Meter display uses actual analyser peak data with a short release smoothing; no random motion remains.
