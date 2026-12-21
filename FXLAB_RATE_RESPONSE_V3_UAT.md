# FX Lab RATE Response v3 — Windows UAT

## Scope
Only the FX Lab PHASE/FLANGE, CHORUS and TREMOLO RATE response changed. The square-tremolo click smoothing remains untouched. No DSP topology, other effect, original artwork, Global FX, or tape handling was altered.

## Current mapping
- 0%: 0.001 Hz (1000 sec / cycle)
- 1%: ~0.029 Hz (~35 sec / cycle)
- 5%: 0.25 Hz (4 sec / cycle)
- 25%: 1.25 Hz (0.8 sec / cycle)
- 50%: 2.5 Hz (0.4 sec / cycle)
- 75%: 3.75 Hz (~0.267 sec / cycle)
- 100%: 5 Hz (0.2 sec / cycle)

The ultra-slow region is intentionally condensed into the first 5% of the slider. The rest is linear in frequency. This is a trial control law; audition both slow ambience and musical usable rates before accepting.

## Windows audition
Serve via the included local Windows launcher, start an audible tape, enable FX Lab, and compare 5/25/50/75/100% RATE for PHASE/FLANGE, CHORUS and TREMOLO. Listen for smooth interpolation (no phase reset), and verify the square tremolo still has softened transitions.

## Known limitations
Browser/Windows audio listening and long-run stability remain user UAT. The historical unit-suite failures have not been resolved by this targeted change. The intermittent all-track-silence incident is not addressed.
