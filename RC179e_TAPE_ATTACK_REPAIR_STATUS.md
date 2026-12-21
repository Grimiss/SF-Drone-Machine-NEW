# RC179e — Tape Attack targeted GUI and defence-block repair

Starting point: Sound Factory RC179d. No audio, tape, Automatron or unrelated game engine files changed.

## Causes
- RC179d used the Block Buster background and then copied several large pieces of that same artwork back onto the canvas before drawing a fresh title. The copied image contained baked-in title/sidebar elements, causing overlapping labels and partial masking.
- The right HUD drew a mixture of leftover Block Buster artwork and overlaid text using uncoordinated Y positions. Boss cropping and title text extended into adjacent HUD sections.
- The bottom DEMO/PAUSE/RESTART/MENU buttons were absolutely positioned on top of a 570px-tall canvas.
- Defence bunker collision was already cell-based, but the previous cells formed overly broad bunkers with narrow openings.

## Changes
- `drone-games-runtime.js`: one-pass header and sidebar; title TAPE ATTACK; genuine TAPES LEFT live countdown; boss image stays within panel; same Block Buster shell/background; five rows of nine enemies with centre-magenta colour; three 72px-wide destructible bunkers with enlarged lower tunnels. Projectile collision checks reference the same individual alive cells that are drawn.
- `drone-games.js`: visible game title/guide/accessibility labels; Tape Attack-only game page class.
- `style.css`: Tape Attack-only layout reserves a separate 32px button strip beneath its proportional 4:3 CRT, avoiding overlay on ship and lower scene.
- `index.html`: RC179e label and legacy visible game selector caption.
- `tests/unit/rc179a-repair.test.js`, `tests/unit/rc179e-tape-attack.test.js`: version assertion and four focused regression tests.

## Limitations
- Source artwork for the game-selection card and original loader MP4 remain original donor assets and may contain original title art. Text and accessible/UI titles are updated; replacing/editing those media requires a separate asset-design pass.
- Need manual desktop visual/game/audio checks, especially HUD font fits and bunker shot-through behaviour. Unit checks cannot establish hardware/audio continuity.
