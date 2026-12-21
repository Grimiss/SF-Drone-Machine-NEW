# RC179a — Games Geometry, User Guide & Input Repair

## Changes
- `index.html`: build label RC179a.
- `style.css`: Games view now matches the **first two Expansion hardware columns' replacement footprint**, x=34 to x=930 and y=75 to y=864 in the fixed 1672×941 shell, rather than the previous x=20..1255 floating overlay. Removed an independent outer transform; fitted existing single 4:3 CRT within the region. Kept processing, Automatron, scopes and sidebar exposed. Adjusted menu artwork sizing and loading options to reduce overlap and restored donor-like guide cassette/J-card presentation.
- `drone-games.js`: Z/X mapped to held left/right in the existing capture-phase keyboard owner; Space captured for game fire and blocked from transport shortcut while Games view active. User Guide menu, four donor covers, main unfolded J-card, and three authentic donor holding pages. Same Games CRT and navigation.
- `donor-games/manuals/`: six original assets (four covers, one unfolded manual, one header).
- `tests/unit/rc179a-repair.test.js`: three new focused integration checks.

## Root cause
RC179 used an independently sized absolute Games rectangle of 1235×789, wider than Expansion's first two mapped control columns (34..930). That visually floated over Tape/Effects. The same distorted display area made game menu cards/loading controls overlap. Existing Games input routing mapped arrows and Space but omitted Z and X.

## Donor User Guide findings
Four selectable covers: D8M4, Block Buster, Alien Attack and Mushroom Run. The mature donor's D8M4 manual unfolds as a horizontally scrollable J-card. The three game-specific covers lead to donor-authored 'OPERATING INSTRUCTIONS / COMING SOON' holding screens, rather than completed manuals. Their source artwork is reused. The main guide contains references to the old D8M4 controls; no comprehensive documentation migration is attempted.

## Input
The same capture-phase Games keydown/keyup listeners handle both key directions (held Z=left, X=right) and Space/fire, stopping further event propagation. Leaving the Games view releases held keys; the existing global Space play/pause remains available in 4-Track and Expansion. No new game keyboard listeners or engine were introduced.

## Unchanged
Three games, menu options and loading videos, Adventure welcome, donor game simulation, RGBY-to-current Auto Mix, major event-to-current Efexascope, audio graph, tape/transport, effects and Automatron.

## Verification
- JavaScript syntax checks passed.
- 189/189 Node unit tests passed (186 existing plus three focused tests).
- ZIP integrity and root-level index verified.

## Limitations / manual checks
- MANUAL VISUAL TEST REQUIRED: exact CRT fit, menu composition/overlap, guide opening, tape/effects/scope-column exposure, no click-through or geometry regressions.
- MANUAL GAME INPUT TEST REQUIRED: Z/X held movement per game, Space fire not stopping tape, return to normal Space behaviour, no stuck or doubled keys after repeated view switches.
- MANUAL USER GUIDE TEST REQUIRED: four covers, scrollable J-card, guide back paths, preservation of loader options.
- NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED: continuous tape, game event music response, Efexascope event transitions and effect tails.
