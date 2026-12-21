# RC174b — AUX1 + Four-Track Oscillifilter Restoration

## Starting point
Built from RC174a, preserving all RC174 AUX work and the stationary Pinch-Roller fix. The requested additional Pinch correction is included: its stationary contact point moves slightly right from x=220 to x=228.

## Mature Oscillatron code located/adapted
The retained `app.js` contains the mature Oscillatron filter implementation:
- `oscFilterCurve`
- `oscMakeShaper`
- `oscMakeFilterBranch`
- `createOscFilterGraph`
- `applyOscFilterConfiguration`
plus the established filter state semantics for Filter, Resonance, Filter Blend, LINK, INVERT and the four historical internal models.

Only filter-related concepts were adapted. Pitch/keyboard/POLY3/glide/octave/pitch-performance code was explicitly not ported.

## Filter model mapping
The mature internal models were adapted to the current locked names:
- SCAN = mature warm ladder-style branch (`goom`)
- VECTOR = mature cleaner/poly-synth branch (`proheim`)
- CLIP = mature gritty/MS-20-style branch (`m2s0`) with 0.32 internal gain compensation
- SWEEP = mature clean DSP branch (`mikro`)

## AUX architecture
Each track now has its own persistent stereo lane:
TRK → existing post Mic/Speaker + Track Level + Pan signal → AUX1 send gain → that track's Oscillifilter lane.

Four independent processed lanes sum into one stereo AUX1 return, which enters the established shared rack before downstream Tape DSP / Global Effects / Master.

MUTE/SOLO eligibility remains applied at the send gains. AUX return cannot feed its own sends or PCM recorder/SOS inputs.

## Interactive display
The Oscillifilter scope reads the four real per-track lane analysers:
- TRK1 red
- TRK2 green
- TRK3 blue
- TRK4 yellow

A trace appears only when that track is genuinely sending and has non-silent signal. Pointer hit-testing selects the nearest active trace and changes only that lane's gesture state.

## Controls
Implemented/persisted:
FILTER, RESONANCE, FILTER BLEND, ATTACK, TIME, RELEASE, SENSITIVITY, FILTER ON, LINK, INVERT, SCAN, VECTOR, CLIP, SWEEP.

LINK couples Filter/Resonance; INVERT reverses only that relationship. INVERT does nothing independently when LINK is off.

Attack affects gesture/filter response smoothing; TIME holds the performed position; Release controls return duration; Sensitivity scales pointer movement.

## OPEN/HIDE CONTROLS
OPEN CONTROLS no longer opens an Oscillifilter popup. It expands the existing Oscillifilter panel vertically to the full established right-hand column height, keeps the screen at the top, places the complete control set below it, and temporarily hides the other two right-column modules. HIDE CONTROLS restores the normal three-module column without resetting audio/state.

## Pinch Roller
Moved slightly right to x=228 so its stationary upper contact sits more directly under the visible kink. It remains stationary across PLAY/PAUSE/REC; rotation only follows tape motion.

## Protected systems
No pitch system restored. No AUX2, Delometer, Preserve Pitch, LOOP/4×/RND, X-FADE or Bounce work added.
No changes to tape path, physical clock, splice phase/Track-O-View synchronization, PCM recording/SOS architecture, Mic/Speaker DSP, Tape DSP, Global Effects, Master architecture or fixed central UI geometry.

## Manual checks still required
NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:
- each track/lane alone and in combinations;
- trace hit-test feel and colour correctness;
- SCAN/VECTOR/CLIP/SWEEP subjective sound;
- LINK/INVERT musical response;
- Attack/Time/Release/Sensitivity feel;
- stereo behavior and gain staging at high resonance/CLIP;
- REV/FRS/Scrub/Fixed/Polyloop through AUX;
- MUTE/SOLO audibility;
- no recursive SOS capture;
- OPEN/HIDE full-column visual fit;
- Pinch Roller contact against the kink.
