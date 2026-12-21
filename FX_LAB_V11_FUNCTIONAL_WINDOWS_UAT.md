# FX Lab v1.1 Functional DSP UAT — Not yet accepted

Based on the Phase 1 Fix 1 playback-only architecture; NO Phase 2 animated wheel, cam or gesture work.

## Revised modules
PHASE / FLANGE, MULTI-DELAY, REVERB, CHORUS, TAPE SATURATION, TREMOLO.
PHASE / FLANGE contains existing flanger delay and four-stage phaser allpass wet graphs in parallel. BLEND 0=phaser, 50=both, 100=flanger; module MIX independent. DSP state per track.
TREMOLO uses stereo gains modulated by a continuously variable phase-offset LFO. SHAPE supports sine, triangle, smoothed square and smooth periodic random. It has independent RATE/DEPTH/STEREO controls, a separate module MIX and per-track state. No shared Global Tremolo instance.

## Session migration
FX Lab state schema v2. Legacy standalone FLANGE and PHASER session settings are migrated to the PHASE / FLANGE slot and former settings retained as legacySide metadata. New TREMOLO is bypassed by default. Session snapshot/persistence still uses existing four per-track fxLab objects.

## Architectural restrictions
Processing is recorded-track PLAYBACK only. NO live input processing, recording path changes, destructive bounce, Print to Tape, physics UI, gesture automation or FX chain reordering in this functional checkpoint.

## UAT
1. Record/load a track; use AUDITION on PHASE / FLANGE, 100% Lab mix.
2. Sweep BLEND end-to-end: PHASE at 0, FLANGE at 100, both at 50. Confirm MIX independently controls dry/wet.
3. AUDITION TREMOLO; verify RATE, DEPTH, SHAPE (4 presets) and STEREO stereo separation.
4. Check all four tracks independently, combinations of effects, ON/OFF, and 0/50/100 Lab mix.
5. Save/reload current and older tapes; inspect existing FLANGE+PHASER data migration.
6. Record with playback FX audible; ensure input/PCM unaffected.
7. Check normal transport, AUX, Global FX, extended playback and CPU.

Audio DSP quality tuning remains a separate future pass. Windows realtime UAT required before acceptance.

## Automated checkpoint verification
- Full unit suite: 985 passed, 30 failed, 1015 total (the baseline Phase 1 Fix1 has 30 known failures).
- Focused FX Lab suite: 8/8 passed.
- Chromium OfflineAudioContext: hybrid PHASE, midpoint, FLANGE, TREMOLO Square and Smooth Random all returned finite non-silent stereo audio.
- Audio performance and DSP refinement on actual Windows hardware remain unverified.
- The mechanical wheel, cam/piston and gesture automation remain intentionally unimplemented pending the relevant phase approvals.
