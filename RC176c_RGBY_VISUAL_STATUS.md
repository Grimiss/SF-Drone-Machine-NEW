# RC176c — RGBY Dot Activity Scaling

## Summary
A small visual-only follow-up to RC176b.

## Change made
- Increased RGBY radar dot growth so that at maximum genuine track activity each dot can reach approximately **2x its base size**.
- Slightly increased active glow to match the larger peak size.
- No changes were made to audio, mixer, effects, Efexascope motion logic, or event behaviour.

## Files changed
- `fourtrack-wireframe.js`

## Implementation detail
Previous activity scaling:
- `dotRadius = base * (0.88 + activity * 0.39)`

RC176c activity scaling:
- `dotRadius = base * (1 + activity * 1.0)`

Glow adjustment:
- shadow blur increased from `4 + activity * 17` to `5 + activity * 19`

## Tests
- `node --test tests/unit/*.test.js` → **145/145 passed**
- `node --check fourtrack-wireframe.js` → passed
- `node --check efexascope-engine.js` → passed

## Manual check required
- Confirm the larger peak size improves readability without overpowering the main Efexascope flight object.
