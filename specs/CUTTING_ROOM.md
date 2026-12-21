# Cutting Room LAT-2000 --- Functional Wireframe Specification

Status: concept stage; build after shared Factory architecture is
stable.

Core design: - draggable loop segments, - per-section REVERSE, - Tape
Flange and Tape Phase per section with enable/state controls, -
draggable fades/crossfades, - cut markers with short crossfade
behaviour, - SCRAMBLE, - DELETE, - multi-step UNDO, - GLUE to commit
selected/all edits into a new edit layer, - time stretch, -
preserve-pitch option.

Operate against the Factory Working Loop and preserve source/version
semantics. Do not invent DAW-style complexity outside this
specification.
