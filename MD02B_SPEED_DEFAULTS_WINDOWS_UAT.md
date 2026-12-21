# GRIMISS Sound Factory — MD-02b Speed Cap & Factory Defaults

## Source
Derived exclusively from `Drone_Machine_v1_4_MD02_Balanced_Particle_Delay_UAT.zip`. Original MD-02 and MD-01 archives remain unchanged.

## Adjustments
- `fxlab-tap-editor.js`: maps 0–100% BALL SPEED into the former 0–40% range. New max is 0.02 × 50^0.8 ≈ 0.457305 (former 40%). New 50% corresponds to former 20%. No physics or delay DSP rewrite.
- `fxlab-phase1.js`: limits imported/saved physics speeds to the new ceiling. Factory speed becomes the new slider midpoint (≈0.095635). Changes fallback Multi-Delay SPEC defaults to TIME 50%, SPREAD 100%, MIX 100%, and ensures a partially specified module without an explicit enabled flag defaults to ON. Explicitly stored module enabled and slider values continue to be respected.
- Existing speed tests updated to verify the new authorised range; three focused tests added in `tests/unit/md02b-speed-defaults.test.js`.

## Why a previously saved effect may still open OFF
Older Save Tape sessions can contain explicit `enabled:false`, `SPREAD:65` or `MIX:48`. This checkpoint does NOT silently change those saved settings. For a genuinely new/default module, the effect is ON and SPREAD/MIX are 100%. To use those settings on an already customised tape, select ON and move SPREAD/MIX to 100%, then save.

## Verification
- `node --test tests/unit/*.test.js`: 1,067 passed; 30 historical failures; no new regression failures.
- MD-01, MD-02, MD-02b and legacy slow-comet tests: passed.
- JavaScript syntax checks passed.
- Original assets and all non-target production files preserved from MD-02.
- Browser/Windows audio was not run here. User listening remains required.

## Windows UAT
1. Start a genuinely fresh session. Open the shared FX Lab. Multi-Delay should be ON, SPREAD 100%, MIX 100%, TIME 50%, BALL SPEED 50%.
2. With a short pulse sound, listen at BALL SPEED 0%, 50%, and 100%. At 100%, movement should be no faster than the old build at 40%.
3. Verify no previous fast-modulation glitching during normal autonomous physics at the revised ceiling.
4. FREEZE, reposition balls, UNFREEZE, and confirm the positions/pan/feedback and retained velocities work.
5. Load a tape with deliberately saved OFF/SPREAD/MIX settings; verify the saved choices are preserved. Legacy high speed must be limited to the new ceiling.
6. Check all 8 route selectors, RETURN, all 6 effects and FX Lab master controls unchanged.

**STOP:** no other effect, gate fades, tape, recording, transport, FX routing, or CF-02 work authorised in this checkpoint.
