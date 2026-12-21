# RC178c — AUTOMATRON layout and ownership clarification

## Summary
Focused follow-up to RC178b.

This pass does two things:

1. confirms and preserves the intended ownership model:
   - AUTO MIX controls track LEVEL, PAN, AUX1 and AUX2;
   - AUTO FX controls only the five Global Effects.
2. simplifies the front-panel automation UI into a single AUTOMATRON section.

## Ownership confirmation
AUX1 and AUX2 remain part of the Auto Mix engine.

In `auto-mix-engine.js`, the four track parameters are:
- `level`
- `pan`
- `osc`  (AUX1 / Oscillifilter send)
- `modo` (AUX2 / Delometer send)

Auto FX continues to work only on:
- tremolo
- delay
- reverb
- phaser
- width

## UI changes
### Main panel
Replaced the earlier split compact layout with:
- `AUTOMATRON` section header;
- one large `AUTO MIX` toggle button;
- one large `AUTO FX` toggle button;
- LOW / MED / HIGH rate buttons under each system;
- one full-width `AUTOMATRON SETTINGS` button.

### Settings
Detailed automation configuration is now moved out of the main panel and into a single modal settings window.

Left column:
- Auto Mix per-track eligibility matrix
- live AUX1 / AUX2 value readout

Right column:
- Auto FX `FX COUNT`
- Auto FX per-effect eligibility switches
- Auto FX status readout

### Expansion Module
Removed the two temporary Expansion Module automation buttons from the user workflow.

## Files changed
- `index.html`
- `fourtrack-wireframe.js`
- `style.css`

## Testing
- JavaScript syntax check passed.
- `166/166` unit tests passed.
- Manual visual/audio verification still required in browser.
