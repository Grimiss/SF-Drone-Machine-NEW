# DM-1649 — Fixed XY gesture pairs UAT

Rollback: Drone_Machine_FX_Rack_Texturing_Refined.zip (unchanged).

Track racks 1–8 use two fixed continuous parameter options per axis. Each option toggles independently. Default first available per axis active. Unavailable positions disabled and blank; no separate OFF button. Assignment buttons and all eligible controls are inside a recessed panel with CRT, soften, transport and speed. Other manual controls remain beneath. MIX stays a single fader, inside the group when assigned, otherwise below. AUX and Global FX assignment interfaces are unchanged.

The audited assignments are defined in `gestureMap` in fx-inserts-stage1.js. Catalogue has 15 algorithms; Morphoscope still has no DSP. Dream Dattorro uses Size/Colour and Damp/Mix, Compressor uses Amount and Drive/Mix, no separate Phase/Flange hybrid exists in this catalogue, Spring Reverb and Global Hall IR retained. Filtoscill retains five modes and all additional continuous parameters; cutoff, resonance, and mix are eligible. Chorus voices stay manual. Existing DSP ranges are unchanged.

New track effects begin with one active parameter per axis. Parameter offsets retain current sound on assignment changes and manual adjustment; each enabled parameter subsequently follows relative reel movement with existing processor smoothing and range clamping. Old saved axes are mapped by parameter name when present in the fixed pairs; removed options are not activated, all parameter values remain intact. This can move an old assignment to the other axis. New active states and offsets survive existing state normalization and JSON serialization. No Save Tape/Load Tape file I/O or routing changes. Older versions will not understand the new gesture state: keep rollback copies of sessions.

Maximum track-rack soften pauses automatic travel without discarding velocity, and resuming by raising the fader continues movement. Manual reel positioning remains possible. The light-grey range box encloses the physical reel footprint. AUX and global scope physics unchanged.

Changed files: fx-inserts-stage1.js, fx-inserts-stage1-ui.js, fx-inserts-stage1.css, tests/unit/fx-gesture-pairs.test.js, this report.

Unit baseline: 1110 pass / 39 fail; final: 1115 pass / 39 fail. Failure names identical to baseline. All five new focused tests pass. Syntax checks passed. Isolated Chromium actual rack component with real controller/state and simulated host (no audio graph) rendered all 15 algorithms, no JS errors or horizontal overflow; representative three-effect rack 1510x844 fit 1600x1000 viewport. Verified UI clicks allow both and neither, and all five Filtoscill model buttons present. Full Windows/desktop integrated UI, listening, save/load round trip and smaller-screen vertical geometry not verified. Dense effects may require vertical scrolling. No claim that the 39 existing failures are resolved.
