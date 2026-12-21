# RC180d — Tape Arcade and scope naming cleanup

## Visible names
- Game 1: WALL OF SOUND
- Game 2: TAPE ATTACK
- Game 3: NEW WAVE
- Scope 1: FILTOSCILL
- Scope 2: DELOMETER
- Scope 3: EFFEXASCOPE
- AUTOMATRON remains correctly spelled.

## Changes
- Updated current shell scope headings and legacy overlay game buttons.
- Updated scope preview and expanded title strings without renaming DSP interfaces.
- Added shared display-name mapping for Games menu/guide/accessibility, with title masks over legacy game-selection card text.
- Drew WALL OF SOUND over the legacy baked-in Game 1 gameplay title, keeping physics and other artwork unchanged.
- Displayed official labels over loader media without renaming or re-encoding historical videos.
- Updated regression assertions for the new shared display mapping; added naming regression tests.

## Deliberately retained identifiers
- Internal game IDs `block`, `alien`, `mushroom`; scope state/engine names `oscillifilter`, `efexascope`, associated JS functions and CSS selectors; all asset filenames and loader paths.

## Source files edited
- `index.html`, `fourtrack-wireframe.js`, `drone-games.js`, `drone-games-runtime.js`, `style.css` and relevant unit tests.

## Verification
- 209/209 unit tests passed; JS syntax checks passed.
- No DSP, transport, automation, rendering geometry, game rules or save format changes.

## Remaining limitations
- The original artwork for game selection, guides and older loader videos still contains its historical lettering as pixels in the source media. The menu overlays present official titles, but the historical text has not been erased from video frames or guide art. Those assets require a separate authorised visual-art cleanup for complete pixel-level consistency.
- Desktop manual checks remain required for title positioning, card overlays, small-window fit, loader labels and actual game/audio behaviour.
