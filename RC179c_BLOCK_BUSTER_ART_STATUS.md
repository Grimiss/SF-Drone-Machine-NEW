# RC179c — Block Buster visual update

- Based on RC179b. Only the Block Buster game presentation and geometry were changed.
- Uses user-provided Tape Arcade illustration, locally packaged as `Assets/tape-arcade-block-reference.png` with existing sample cassette blocks, score values and paddle removed. This reproduces the original header, pixel-space background, boss panel and borders.
- The playable engine renders ten cassette-shaped blocks per row across five rows: bottom red, then green, blue, yellow, top cyan. Columns five and six are magenta on every row.
- Score, lives, current level, cassette count and NEXT cassette are dynamic; paddle and ball are live and collide with cassettes.
- Block Buster canvas uses 760×570 native 4:3. Alien Attack/Mushroom Run remain 760×470.
- Demo mode, controls, ball physics, scoring, RGBY/Automatron emission and integration retained. Cyan event is emitted with `colour:'cyan'` and existing RGBY controller behaviour remains authoritative; no reassignment to another track is made.
- Games menu and shared view slot unchanged.
- Game control overlay is dim at rest and brightens on hover or focus so it remains accessible without obscuring the artwork.
- Visual and audio quality must be checked manually in desktop browser.
