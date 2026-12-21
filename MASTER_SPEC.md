# Sound Factory --- Master Implementation Specification

## Product model

Sound Factory is a modular virtual-hardware audio environment, not a
DAW. Core philosophy: Capture • Degrade • Transform • Collide •
Discover.

Canonical signal/workflow model:

`Source Material → Shared Factory Working Loop → Active Module → Shared SF Rack → Master → Performance Capture`

The Factory owns the Working Loop and session state. Modules may retain
private, uncommitted experiments.

## Shared Factory Working Loop

-   Factory-owned and non-destructive.
-   Normal working-loop concept remains up to 60 seconds.
-   Changes only on deliberate commit.
-   Preserve:
    1.  original source,
    2.  latest committed Working Loop,
    3.  previous committed Working Loop.
-   Do not silently inherit private/uncommitted module changes.
-   Remember provenance for Working Loops selected from longer source
    material.

### Switching modules with uncommitted changes

Offer: - `Commit` - `Leave Uncommitted` - `Cancel`

`Leave Uncommitted` preserves that module's private experiment exactly
for later return.

### Commit scopes

-   `SOURCE`: source/edit result without module/global processing.
-   `MODULE`: bake the active module's specialist
    transformation/performance. This is the normal/default choice.
-   `FULL`: bake everything heard, including shared SF rack/master
    processing as defined by implementation. Commit operations must be
    explicit and non-destructive to preserved source/version history.

## Module state

-   Inactive modules retain complete state and private experiments.
-   Inactive modules stop unnecessary background audio processing.
-   Returning to a module restores it as left.
-   Shared rack persists across module switching.

## Shared rack

Locked conceptual order:
`MODULE OUTPUT → TAPE TYPE → TAPE CONDITION → CHARACTER → EFFECTS → MASTER`

Shared Character includes AGE, HISS, W&F. Tape Type includes NORMAL /
CHROME / METAL with intentionally audible cassette-faithful
differences: - Normal: darkest/noisiest, earliest
saturation/compression. - Chrome: clearer/quieter, more headroom. -
Metal: cleanest/lowest hiss, highest drive threshold.

Shared Effects: Tremolo, Delay, Reverb, Phaser, Width. Delay/Reverb
processing/tails are persistent and should not be unnecessarily torn
down by transport operations. Master Tone/Volume are part of final
audible output; default Master Volume remains 50%.

FRS (Focus / Relax / Sleep) is behavioural/macro control, not a serial
audio stage.

## Long source material

Some source/module material may exceed 60 seconds. When entering a
loop-based module with longer source material, offer: -
`Use Current Working Loop` - `Create New Working Loop from Source`

Creating a new loop allows explicit selection of a section up to 60
seconds. Never silently take the first minute. Preserve original long
source and provenance so another section can later be selected.

## Performance Capture

Separate from Working Loop commits. - Records final audible Factory
output after active module + shared rack + master. - Not limited to 60
seconds; support 5/10/20 minutes and longer. - One selected module per
live take; disable module switching during capture. - Capture live
module controls, module processing and shared rack changes. - Initial
master format: WAV. FLAC can follow later.

### FX tails

`Capture FX Tails` preference defaults ON. On STOP, active playing stops
but capture continues through Delay/Reverb tail. If tail exceeds a
sensible maximum, fade it cleanly rather than truncate. Preference may
disable tail capture.

## Session system

SAVE SESSION / CONTINUE LAST SESSION must preserve enough state to
reopen the Factory where it was left, including: - current committed
Working Loop, - original source, - previous committed Working Loop, -
active module, - state of every used module, - uncommitted private
module states, - shared SF rack settings, - D84M extra-channel
content, - relevant routing/assignments and Working Loop provenance.

## Cross-platform architecture

Target Android, Windows and macOS from a shared core. Keep
module/DSP/session logic platform-neutral. Abstract platform-specific: -
file import/export, - microphone/audio-device access, - audio
settings/device selection, - permissions, - storage/session paths, -
windowing, - packaging.

## Geometry/UI constraints

Do not casually alter overall canvas/aspect, rack width, fixed 5U bay,
bottom shared rack, right selector column, outer frame/borders or
structural proportions. Functional wireframe first; finished GUI skin
later using reusable controls/components.

## Current implementation baseline

Current repository is a browser/Web Audio functional wireframe with
principal code in `app.js`, `index.html`, `style.css` and `Assets/`.
Existing donor/shared DSP code is present. Refactor incrementally; do
not rewrite simply for aesthetic cleanliness.


## RC138 track-strip refinement
- Add deliberate spacing after MODOSCOPE send before downstream channel controls.
- Each track has a non-destructive MIC SIM and SPEAKER SIM section with independent ON/OFF buttons and character sliders.
- Each track has an INPUT selector, default IN1.
- Each track has a dedicated non-destructive REVERSE control for that track loop.
- PAN, MUTE, SOLO and ARM remain per-track.
- Channel faders remain shortened so they do not collide with AUX/simulation controls.


## RC138 consolidation
- Transport adds SCRUB, SCRUB SENS and SPEED MOD OVERRIDE.
- TAPE-O-SCOPE inherits Loopbox control set and displays four track lanes.
- Full Oscillatron workspace uses the established large-scope / modulation / keyboard layout.
- Auto Mix controls remain on the 4-track view and operate the real four-track/shared rack state.

## RC138 geometry and control-language lock
- RC138 is a geometry/control-type pass only; no new feature scope.
- Track LEVEL remains a vertical fader. PAN remains a horizontal slider.
- OSCILLATRON and MODOSCOPE per-track AUX sends are rotary knobs.
- MIC CHARACTER and SPEAKER CHARACTER remain horizontal sliders.
- SCRUB and SCRUB SENS remain rotary knobs; SPEED MOD OVERRIDE remains a horizontal slider.
- TAPE CHARACTER AGE, HISS, W&F and GAIN are rotary knobs. SAT and COMP are LED indicators only.
- TAPE CONDITION OLD/WORN/DEGRADED remain buttons.
- GLOBAL EFFECT amounts remain horizontal sliders with individual ON/OFF controls and a section bypass.
- MASTER TONE and MASTER VOLUME are rotary controls; Volume is visually larger.
- The main geometry must preserve the Affinity-derived hierarchy while reducing dead space: shorter channel bank, less oversized tape bay, deeper Character/Condition/Master/Global FX areas, and aligned lower edges across Global FX, Master and FX-Scope.


## RC138 integrated TAPE-O-SCOPE
- TAPE-O-SCOPE is now a built-in physical panel in the centre column immediately above MASTER.
- It contains the inherited Loopbox control set and a four-lane track/splice view.
- SHOW/HIDE does not remove or reflow the panel: closing it places a physical cover over the same fixed footprint.
- The 4-TRACK TAPE TAPE-O-SCOPE button toggles this built-in panel rather than opening a modal window.


### RC138 TAPE-O-SCOPE display rule
The integrated TAPE-O-SCOPE always shows all four track waveform lanes. The detailed TAPE-O-SCOPE control bank may be hidden or shown without changing the physical panel footprint. When hidden, the waveform lanes expand to the full available width; when shown, the lanes compress horizontally to share the section with the controls. The redundant internal reel/tape schematic is removed because the main 4-track mechanism already provides that visual.

## RC148 Global Effects macros
- The Global Effects / Post FX rack retains five individual vertical effect faders and individual ON/OFF controls.
- Beneath the five faders are two full-width horizontal macro controls: GLOBAL INTENSITY and GLOBAL SPEED OVERRIDE.
- These macros belong to the shared post-FX stage, not to an individual channel.
- The channel bank may be slightly shorter to accommodate the taller Global Effects rack while preserving the overall 16:9 machine geometry.


## RC148 functional control pass
- Four track channel controls now maintain live state: input, reverse, mute, solo, arm, pan, level, AUX sends, mic/speaker sim, X-FADE, loop trigger, splice and SOS.
- Transport, loop length, tape type, FRS, speed override, scrub controls, Character, Condition, Global Effects, Master and Auto Mix are interactive and persistent.
- Integrated TAPE-O-SCOPE detailed controls now maintain working UI state and remain linked to the shared four-track loop state.
- Auto Mix manipulates the real channel faders and shared Character state rather than a duplicate mixer.
- Bounce FX to Tape updates the chosen track state non-destructively at wireframe level.
- State is persisted locally so the wireframe reopens in the last-used control state.

### RC148 four-track Loopbox parity rule
The 4-Track is the direct evolution of Loopbox, not a separate simplified recorder. Existing Loopbox recording, transport, TAPE-O-SCOPE, count-in/metronome, one-pass/continuous, SOS, Mic/Speaker Sim, erase-head, splice, scrub and tape-loop behaviour should be retained and generalized to four tracks wherever possible. Cosmetic VU behaviour is non-blocking until functional parity is achieved.


## RC156
Main-machine simplification: Track-O-View waveform-only lanes with REV/EDIT; simplified track strips; immediate Count-In/Metronome toggles; Expansion Module navigation surface. Existing deep state preserved for later relocation.
