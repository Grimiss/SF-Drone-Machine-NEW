# RC180bb — Fade curve gesture correction

Starting point: RC180ba. This is an interaction-only correction; the original RC180ba ZIP is unchanged.

The former RC180ba code inverted the Fade In parameter sign but preserved Fade Out's, without asserting the resultant two gesture shapes. This checkpoint separates the two gesture mappings in `fadeCurveDragValue()` and validates both sides against the existing envelope exponent model.

Forward TAPE VIEW, drag curve handles horizontally:
- Fade In: RIGHT increases its exponent, producing a gentler/shallow start; LEFT decreases exponent and makes the start steeper.
- Fade Out: RIGHT decreases its exponent, producing a gentler release; LEFT increases exponent and makes the start steeper.
- REV mirrors the on-screen horizontal gesture as before.

No change to the fade DSP, waveform layout, source gains, ROTATION PATTERN backgrounds, physical tape, PCM writer, recording engine, or capture timing.

Automated tests: 455 passed / 0 failed (`npm run test:unit`). Manual Windows browser dragging/audio audition is still required.

Windows UAT: open EDIT with fades enabled; drag the Fade In curve handle right and left, then Fade Out right and left. Check that the curve and audio behave as intended, including after saving/loading. Stop here for feedback; do not promote to the accepted baseline without UAT.
