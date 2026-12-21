# RC180y — Track-strip internal geometry repair

Baseline: RC180x. Target: RC180y. Scope: CSS track-strip positioning and build label only. No changes to DSP, audio graph, controls, lower panels, effects, Track-O-View, or persistence.

## Track strip adjustments (all four, same selectors)
- Kept outer track size 138 px tall, 4× bank 552 px, and shared Track-O-View 552 px.
- Upper INPUT/PAN band retained at Y=25 px.
- Rotary bank moved into a dedicated lower control band starting Y=58 px, with 11-px headings EQ / FILTER / AUX 1 / AUX 2 above the original knobs. Knobs use 35 px diameter, and original EQ/LP-HP/destination legends remain underneath.
- LEVEL fader and live meter aligned at Y=62 px with 64/65-px-height regions; no control replacement.
- Existing ARM/SOS/SOLO/MUTE stack remains in the original location.
- Status footer moved to Y=126 px, leaving it below the main control bank.
- Lower bank remains at Y=559 px, and Tape processing, Automatron and Scrub+Master panel geometry is untouched.

## Files changed
- style.css (RC180y override appended)
- index.html (build label)
- three historical test files (build-label expectations only)
- tests/unit/rc180y-track-spacing.test.js (three new static/layout tests)
- this report

## Verification
- Unit tests: 363 passed, 0 failed.
- No live Chromium screenshot or manual click/audio test performed. Manual UI verification required for physical spacing, glyph placement, and hit targets. Manual audio verification required as usual, though no DSP or audio code was modified.
- Stage 2 not started.
