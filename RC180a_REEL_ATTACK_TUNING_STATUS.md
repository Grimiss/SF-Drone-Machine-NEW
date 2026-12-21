# RC180a — Reel Attack tuning pass

## Scope
Targeted Game 3 tuning pass only.

## Changes made
- Replaced the temporary line-spoke reel drawing with a filled tape-reel silhouette closer to the supplied three-spoke reel reference.
- Reduced the Reel Attack formation from 48 enemies to **36 total reels**.
- Kept six colours, now with **6 reels of each colour**.
- Reworked the formation to **6 rows × 6 columns** so it fits cleanly in the existing Tape Arcade playfield.
- Changed swoop spawning so attacks are randomly launched in groups of **1, 2 or 3**, weighted toward smaller groups.
  - Current weighting: 1 reel ≈ 58%, 2 reels ≈ 28%, 3 reels ≈ 14%.
- Retained the cap of 3 simultaneous diving reels.
- Adjusted the wave layout helpers so formation positioning and return-to-formation both use the same shared coordinates.

## Files changed
- `drone-games-runtime.js`
- `tests/unit/rc180-reel-attack.test.js`

## Validation
- `node --test tests/unit/rc180-reel-attack.test.js` ✅
- `node --test tests/unit/*.test.js` ✅ (201/201 passing)

## Notes
- This pass does not alter Tape Buster, Tape Attack or shared audio architecture.
- EVIL REEL boss implementation remains pending shared boss/conversion support.
