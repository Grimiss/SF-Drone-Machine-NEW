# RC173 — Global Effects DSP parity / final restoration checkpoint

## Implemented
- Tremolo: retained the predictable primary stereo LFO and added independent slow opposing drift for analogue movement.
- Delay: preserved the filtered persistent stereo delay/feedback core and added subtle independent delay-time drift.
- Reverb: deliberately left the current convolver/tail architecture intact.
- Phaser: retained four stereo all-pass stages and added bounded feedback plus depth-scaled movement.
- Width: retained the existing Haas/pan base and added slow independent delay-time modulation.
- Individual ON/OFF, Depth, Global Intensity and Global Speed Override remain the controlling macros.
- All new modulation nodes are created once with the persistent rack; parameter movement updates AudioParams rather than rebuilding the graph.
- No recording, tape DSP, Mic/Speaker, transport, Track-O-View, Scrub, UI geometry, loop-mode, AUX or Master architecture was redesigned.

## Tail architecture
Delay and Reverb nodes remain inside the persistent shared rack and are not rebuilt by transport/record/scrub/wrap events.

## Manual checks still required
Subjective analogue character, stereo width/mono compatibility, high-intensity multi-FX gain staging, and real audio-device integration require manual listening.
