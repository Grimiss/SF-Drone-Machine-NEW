# Sound Factory RC179 — Drone Machine Games restoration

## Authority / scope
The requested brief named RC178g; RC178i was used as the latest working descendant to preserve the later Oscillifilter RGBY display repair. Current Sound Factory mixer, tape graph, transport, effects, Automatron, Noise Gate and scope column remain authoritative. Games is a Drone Machine view, not another SF machine.

## Files changed or added
- `index.html`: Games view enabled; 4:3 CRT surface embedded; RC179 label; script links.
- `style.css`: Games surface, restrained CRT bezel, 4:3 viewport and donor-card-relative UI presentation.
- `fourtrack-wireframe.js`: connect Games navigation to the existing current machine; preserve state when switching 4-Track/Expansion/Games; games event adapters reference current Auto Mix/Efexascope objects.
- `drone-games-runtime.js` (new): mature donor `src/ui/GameRuntime.js` game logic wrapped for the existing script environment. Donor mechanics, canvas size, RGBY events, scoring, lives, level logic, timing and DEMO implementation retained.
- `drone-games.js` (new): Games CRT menu, loader, loader-loop, Adventure welcome, input ownership, hot switching, semantic event routing.
- `donor-games/**` (new): mature donor game-card/menu/reference artwork, loader MP4s, Spectrum font and Adventure welcome background.
- `tests/unit/rc179-games-view.test.js` (new); RC178g placeholder assertion updated to verify the newly active Games view.

## Donor details traced
- Arcade gameplay canvas is **760×470**. Surrounding Games presentation has **4:3** CRT proportions; the entire Games view uses one 4:3 container, with a 760×470 canvas drawn proportionally inside it.
- Mature game IDs: `block`, `alien`, `mushroom`; Adventure is a story/welcome page, not gameplay.
- Spectrum menu game artwork references donor RC188 images. Loading screens use exactly the three donor MP4 files, with ON/OFF presentation selection.
- **Loader loop** is a separate presentation mode: plays Block Buster, Alien Attack and Mushroom Run loading videos in rotation, beginning the next around 56 s or media end; pause/resume and close are supported. It does not initialise or reload the arcade simulation.
- Donor DEMO mode uses autonomous paddle/player/shot movement and LIVE uses human controls. Pause affects the GameRuntime simulation, not the tape transport.
- Speed: FRS Focus 1.00, Relax 0.75, Sleep 0.50, multiplied by `1 + 0.05*(level-1)`.
- Mature game events: `colour-event`, `colour-cleared` (RED/GREEN/BLUE/YELLOW; other colours not mapped to track identity); significant `life-lost`, `stage-complete`, `game-over`, and Mushroom `special-enemy-killed` events.
- The donor Adventure screen was a story and navigation placeholder about the planet AMBIENT and robot invaders. Story and donor background artwork restored; the old donor's Build Your Drone / FX Station / TV Mode / User Guides navigation targets are not recreated because those donor application surfaces are not part of this integration.

## Current-machine ownership
- Four Track and Expansion are other views of the same state and audio graph. `gamesView.leave()` pauses the game simulation (if running), not transport. Returning uses the donor ready countdown and restores the same game object when appropriate.
- RGBY events route through **current `SoundFactoryAutoMixRuntime.gameEvent(color)`**. That engine checks whether Auto Mix is enabled, each parameter eligibility, manual-override timer and track state. The game never writes audio nodes, faders or aux sends. Auto Mix OFF does not automatically turn on.
- Major events call the **existing `SoundFactoryEfexascopeRuntime.trigger()`**, subject to its enabled/trajectory restrictions and event ownership state. Requests are throttled by 2.6 seconds to avoid rapid repeats; existing Efexascope determines whether a valid event can start. No second effects engine.
- The old donor ZX mixer and donor Auto Mix manager were not installed. Sound Factory Auto FX and Auto Mix algorithms remain unchanged.
- While Games is visible, capture keyboard input for arrows, space, E, *, enter, P and Escape so a game action cannot also trigger the machine transport/record/navigation shortcut. Keyboard Escape returns to menu; sidebar always permits switching views.

## State/persistence
- The game's menu-selected ID and loading-screen choice are serialisable as `state.games` in existing state saves. These are not added as user preferences.
- The running game's object is retained in memory across view switches, with game simulation paused while away; it is not serialised at individual-frame granularity. Scores/lives/current simulation are not Preferences and should not be assumed restored by a fresh session load.
- Loader-loop is a presentation activity, not a saved musical state.

## Checks
- JavaScript syntax checks completed.
- 186/186 Node unit tests passed, including eight RC179-focused structural/behavioural tests.
- Browser/visual execution **not completed**: the container's Chromium instance blocks local app pages with the message `Your organization doesn't allow you to view this site`.

## MUST be checked manually before shipping
**MANUAL GAME TEST REQUIRED:** menu interactions, all three arcade games, scoring, keyboard controls, pause, DEMO/LIVE, return from Adventure, loader playback/loop and eventual game-over.

**NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:** music continues through view changes and game pause; event-triggered mix moves; major event/Efexascope behaviour; effect tails; game SFX; user override during gameplay.

**MANUAL VISUAL TEST REQUIRED:** 4:3 CRT dimensions/menu artwork, asset alignment, game canvas composition and keyboard focus, loading screens, Adventure story and CRT/glow, right scope-column unaffected.

## Known limitations
- Existing Efexascope `trigger()` requires a usable recorded trajectory; without one a major game event makes a request but does not invent an event.
- Adventure's donor story/background are preserved, but its links to obsolete donor application surfaces are deliberately not emulated. `GAME MODE` returns to Games Menu.
- Exact paused mid-game frame is held only within a running app instance, not guaranteed across reload or session restoration.
- No gamepad implementation and no Oscillifilter/Delometer internal automation added.
- Browser UI could not be tested here; desktop UAT is necessary.

STOP at RC179. Do not begin RC180.
