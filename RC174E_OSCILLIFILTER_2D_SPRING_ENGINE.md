# RC174e — Oscillifilter 2D Spring Performance Engine

## Starting point
Built from RC174d so the prior spring/intersection work and the repaired right-column/sidebar containment remain intact. The supplied brief calls this RC174c, but RC174c/RC174d are already occupied by the layout repair and 1D spring checkpoint; this build advances to RC174e.

## 2D engine
Each of the four active filter lanes now has one independent authoritative 2D performance state:
- X displacement / velocity / pending impulse
- Y displacement / velocity / pending impulse
- Attack uptake
- Time/inertia
- Release spring-back

Y is the temporary filter/cutoff excursion.
X is the temporary Oscillifilter wet-return stereo excursion.

## Intersection
The existing segment-based intersection is preserved:
- previous pointer sample -> current pointer sample;
- test against every genuinely active trace;
- use the trace's current displaced Y position;
- 7 px hit tolerance;
- sparse fast gestures still detect crossed traces;
- one gesture can strike several traces sequentially.

## Energy / impulse
At each trace crossing the full gesture vector is used:
- horizontal displacement/velocity -> X impulse;
- vertical displacement/velocity -> Y impulse;
- overall speed + distance -> energy;
- Sensitivity scales both dimensions;
- horizontal energy is internally restrained to 68% of the main vertical/filter response.

## Stereo stage
Each Oscillifilter lane now has one persistent `StereoPannerNode` on the WET branch only.

The lane input is already the track's established post-pan stereo AUX signal. The performance panner therefore applies a temporary wet-return spatial offset without moving or rewriting the track PAN control and without panning the dry track path.

No source is collapsed to mono by the routing change; the existing stereo signal is fed through the persistent Web Audio panner.

## Visual/DSP state
The same X/Y state drives:
- Y trace displacement;
- X visual waveform offset (clipped inside the Oscillifilter canvas);
- cutoff;
- LINKed resonance from Y only;
- wet-return stereo panning from X only.

Diagonal gestures therefore perform filter and stereo simultaneously.

## Base controls / LINK
FILTER, RESONANCE, FILTER BLEND, model and track PAN remain base settings and are not rewritten by performance.

LINK uses only temporary Y/cutoff movement.
INVERT reverses only that temporary LINK relationship.
Horizontal X movement never changes resonance.

## Physics
ATTACK = impulse uptake.
TIME = low-damping momentum/inertia duration.
RELEASE = spring-back in both X and Y.
SENSITIVITY = overall gesture responsiveness.

Physics uses elapsed time with a 50 ms maximum step and clamps X/Y, velocities, impulses and DSP values.

## Protected systems
AUX topology is unchanged.
Four independent lanes and shared AUX1 return are unchanged.
RC174c right-column containment and OPEN/HIDE layout are unchanged.
Transport, recording/SOS, Fixed/Polyloop, REV, FRS, Scrub, Mic/Speaker, Tape DSP, Global Effects, Master and tape mechanism are unchanged.
No pitch processing or performance recording was added.

## Manual verification
NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:
- horizontal-only gentle/violent movement;
- obvious but controlled left/right wet-return movement;
- diagonal up/right and down/left;
- stereo sources and panned tracks;
- high Sensitivity + LINK + high Resonance + CLIP;
- all four tracks independently and in sweeps;
- OPEN/HIDE while traces are moving.
