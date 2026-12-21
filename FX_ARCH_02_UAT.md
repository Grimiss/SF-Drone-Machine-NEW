# FX-ARCH-02 — Universal Effects System — Experimental UAT

Rollback: Drone_Machine_UI_TRACK_02_Final_Adjustments_UAT.zip (unmodified). This is an integration/UAT checkpoint, not a release candidate. Extract separately and keep your existing build and a backup of your sessions. Do not overwrite a working copy.

## Implemented
- Eight independent serial, three-slot track racks; reusable non-modal floating editor, effect type/algorithm selectors, per-effect enable and MIX (100% default), drag/reorder at footer, independent state and saved order.
- Square FILTOSCILL-style gesture view, original reel artwork, infinite throw by default, speed/freeze/reset, reassignable distinct numeric X/Y parameters; remaining controls outside gesture section. If an algorithm has only one numeric parameter (Global Hall IR), it uses one axis. Empty slots allocate no DSP. Missing DSP slots pass dry in inserts and are silent on AUX.
- Two selectable shared AUX buses, wet-only, existing send knobs retained; floating single-effect editors. The old per-track AUX processor lanes no longer run; original code retained. Existing legacy shared FX Lab/AUX3 retained separately. Native Global FX processors and tape engine retained.
- Global FX Scope: cassette artwork, red radar, slower sweep, INF/SPEED/SOFTEN, five clickable participation selectors. These control gesture participation, not effect bypass.
- Upper-track fader wheel handler covers the enlarged bay. Track layout remains unchanged.

## Algorithm catalogue
DELAY: Multi-Delay (FX Lab), Delometer (existing tape-delay DSP), mikroSEQ Delay (donor).
REVERB: CloudSeed (NO DSP), Modulated Hall (donor), Spring Reverb (donor), Global Hall IR (existing convolution with 04_ST_Hall_05.wav), Dream Dattorro (existing FX Lab).
MODULATION: Chorus, Phaser, Flanger, Tremolo, Filtoscill (SCAN / VECTOR / CLIP / SWEEP + LEGACY track filter).
TEXTURE: Tape Saturation, Compressor, Morphoscope (NO DSP).

CloudSeed was not found in the supplied code. Global FX Hall uses a convolution impulse response, not CloudSeed. Morphoscope remains deferred; no replacement DSP invented. Existing native DSP wrappers and mappings have been adapted for isolated wet/dry routing; exact audible parity (especially Filtoscill and Delometer, and combined Phase/Flange and Tape Sat/Comp split into individual entries) is not yet established. Legacy per-track filter settings are retained for compatibility. Detailed old AUX-specific gesture/game coordination has not been migrated or verified for the shared buses. Old saved-session migration and physical fader end-stop scrolling require Windows testing.

## Donor DSP
The supplied mikroSEQ `src/effects.js` is reproduced unchanged in `vendor/mikroseq/effects.js` and embedded unchanged (apart from outer whitespace) in `mikroseq-fx-worklet.js`, followed by a stereo AudioWorklet adapter. Original notes and test source are in vendor/mikroseq. Original donor ZIP untouched. One processor per selected effect, stereo bus, no donor modulation or EQ, neutral master/pan. Wet-only donor output is mixed by host insert dry complement or AUX return; bypass gates input, allowing tails. Source donor SHA256: 45b47ad7333a64284d91e8871b5f752b07320f49f835da1fb695fea4712c963d. Source tests were run against the unmodified complete donor checkout; the copied original test script depends on donor context. Donor result log included.

## Verification
- Original Drone Machine unit suite: 1094 passed, 34 failed (1128 total).
- Updated suite: 1094 passed, 37 failed (1131 total, including 3 new passing tests).
- New failures: historical visual tests for RGBY scope satellites, old TS08 scope background/centred grid, old TS21 UFO art. Existing assertions not edited or suppressed.
- Donor DSP suite: 16/16 passed. New tests cover catalogue/placeholder routing, persistent reorder, independent state, donor-byte preservation and simulated stereo AudioWorklet impulse/tail/disposal.
- Adapted offline Chromium rendering: opens/closes three-slot rack, selects donor delay/hall/filter, selects AUX Spring and opens single editor, no uncaught JS errors. Actual host worklet loading was blocked/unavailable in this environment; screenshot shows runtime unavailable status where applicable. Full browser navigation was blocked by environment policy, so not equivalent to normal hosted/Windows use. Cassette/audio asset loading is stubbed in this harness. No claim of verified audio output in the real application.
- Unverified: real-time worklet registration and audio across all tracks/AUX, CPU at 26 effects, exact native DSP sound/parameter parity, game/legacy session migration, drag/fader mouse-wheel on Windows, full audio/transport regression. Bypass does not necessarily eliminate CPU use from allocated processors. Keep baseline rollback until those pass.
