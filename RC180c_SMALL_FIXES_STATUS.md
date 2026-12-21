# RC180c — NEW WAVE / Tape Attack corrections

Baseline: RC180b.

## Changes
- Moved NEW WAVE's player-ship y-coordinate from 481 to 500 in both initial game state and reset/restart. This matches Tape Attack's position and keeps its shared ship sprite.
- Changed visible REEL ATTACK labels to NEW WAVE in gameplay, game menu, menu artwork label overlay, accessibility name, and game guide labels. Existing `mushroom` internal game ID and donor asset filenames remain unchanged.
- Changed Tape Attack defence-block live cell fill from cyan (#28e8f3) to blue (#2457ff). No shield shapes or collision tests changed.
- Updated build label to RC180c.

## Files
`drone-games-runtime.js`, `drone-games.js`, `style.css`, `index.html`, affected unit tests.

## Verification
- JavaScript syntax checks passed.
- 207/207 unit tests passed (including 3 RC180c regression checks).
- Manual visual/audio verification remains to be performed on the desktop.

## Not changed
Tape Arcade game logic, formations, swoop weighting, scoring, audio graph, keyboard ownership, session/transport and Sound Factory geometry.
