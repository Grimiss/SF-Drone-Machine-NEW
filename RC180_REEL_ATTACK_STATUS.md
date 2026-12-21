# RC180 — Return of the New Wave / Reel Attack

## Scope
Replaces the old Centipede-style `mushroom` game implementation while keeping the internal Games selector id and the current Drone Machine audio, keyboard, view, and automation integration.

## Changed
- `drone-games-runtime.js`: replaced only Game 3's state, shooting, scoring, movement, collision, and drawing code. Other two games retain their implementations. Uses six shuffled rows of eight original code-drawn rotating reels, colour counts eight per colour, sine-driven formation, bounded curved dives (1–3 concurrent), optional fragment projectiles, 30/60 scoring, single projectile, three lives, and one 3000-point extra life. Sidebar uses REELS LEFT and original pixel-art miniature EVIL REEL drawing.
- `drone-games.js`: Game 3 displayed as REEL ATTACK and uses existing 760×570 4:3 Tape Arcade page/control strip. The old Mushroom Run loading video is bypassed on Game 3 to avoid displaying the obsolete game; other video loaders and loading-video loop unchanged.
- `style.css`: displays an original simple reel Game 3 selection card instead of old centipede card.
- `index.html`: RC180 build label.
- `tests/unit/rc180-reel-attack.test.js`: tests Game 3 state and selectors; previous version-label assertion updated.

## Shared features
Existing GameRuntime lifecycle, `#beginNextStage`, `#beep`, RGBY `#emitGameEvent` → current Auto Mix, current Efexascope event scheduling, Games keyboard ownership/SPACE, Sound Factory transport, UI view slot, and Game Sounds level/mute handling retained.

## Not implemented — important dependency
The requested multi-phase EVIL REEL boss and EffexaScope *conversion* cannot be implemented by invoking an existing boss feature: the current code has only major-game-event → Efexascope trigger integration, not a full shared boss/conversion progression API. A themed preview is shown. Endless waves continue with increasing capped difficulty, rather than claiming the episode is completed.

## Tests / verification
201/201 Node unit tests passed, including three new Reel Attack tests. JS syntax checks passed. Final visual/gameplay/audio checks require desktop testing. Existing tests mainly cover engine invariants and integration source rather than live audio/boss completion.
