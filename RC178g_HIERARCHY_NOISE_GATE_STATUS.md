# RC178g — Drone Machine hierarchy, naming, transport-linked Tape Character noise gate

## Files changed
- `index.html` — Drone Machine title, nested navigation, Games disabled placeholder, one Expansion Noise Gate switch, RC178g label.
- `fourtrack-wireframe.js` — Noise Gate persisted state/transport-linked gain, live UI event and sync, no peer Drone Machine overlay nav.
- `style.css` — compact grouped sidebar, gate in existing Expansion User Preferences footprint.
- `user-preferences.js` — include the Noise Gate's boolean configuration with Character preferences.
- `tests/unit/rc178g-hierarchy-noise-gate.test.js` — hierarchy, naming, persistence, noise signal-path focused checks.

## Hierarchy
SOUND FACTORY is the host; DRONE MACHINE is one instrument with 4-TRACK and EXPANSION views. GAMES is a disabled third-view placeholder for RC179. CUTTING ROOM remains separate. Existing 4-TRACK / EXPANSION navigation toggles the same running instrument, without reinitialisation. `E` shortcut remains as before.

## Character noise gate
Two continuously looping generators were traced in `shared-rack.js`: `ageNoiseSource → ageNoiseGain → ageLow... → characterOutput` and `hissSource → hissGain → characterOutput`.
Both feed the existing effects after `characterOutput`. Only the dedicated noise-source gains are changed; audio input signal, recorded audio and downstream Delay/Reverb/Delometer tails are not muted or reset.

- Noise Gate ON (factory default): Age Noise and Tape Hiss fade out at PAUSED/STOPPED, and fade back on PLAYING/RECORDING; the existing character amount/tape-type scaling remains intact.
- Noise Gate OFF: noise-source gain follows current Character settings even when transport is stopped or paused. This is the requested continuously alive machine option.
- Both use `AudioParam.setTargetAtTime` smoothing (`.025s` time constant) to avoid hard discontinuities. No global output mute.
- Tape Condition's separate surface-noise generator already responds to transport via the existing condition engine and is intentionally unchanged.
- Noise Gate is independent of Auto Mix, Auto FX, and eligibility/automation UI.

## Persistence
`state.character.noiseGate` defaults to true. Local/session state stores it in the existing serialised `state`. User Preferences snapshots store its boolean and apply it as part of `character`. Existing older saved states lacking the field are normalised to ON.

## Tests
- JavaScript syntax check: pass.
- 175/175 Node unit tests pass, including four new focused RC178g checks.
- NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED: audible noise gating, absence of clicks, continuation of effect tails, Noise Gate OFF behaviour.
- MANUAL VISUAL TEST REQUIRED: sidebar hierarchy and compact Expansion placement, naming, fixed geometry.

## Limitations
The GAMES button is intentionally disabled; actual Games Mode is RC179. No browser/desktop live audio validation was performed. Existing audio engine and Auto Mix/Auto FX algorithms are unchanged.
