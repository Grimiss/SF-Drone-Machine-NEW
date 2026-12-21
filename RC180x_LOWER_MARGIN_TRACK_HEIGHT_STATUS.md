# RC180x — Use free lower chassis margin for track height

## Baseline and scope
- Authoritative source: RC180w; no changes to DSP, audio processing, track state, loop timing or persistence.
- Fixed outer chassis remains 1672 × 941.
- Only main 4-Track view has expanded. Expansion and Games controls remain otherwise untouched.

## Before → after geometry (application coordinates, pixels)
| Item | RC180w | RC180x |
| --- | --- | --- |
| Main-left shared view slot height | 789 | 865 |
| Combined four-track bank height | 492 | 552 |
| Individual track control strip height | 123 | 138 |
| Track strip origins Y | 0, 123, 246, 369 | 0, 138, 276, 414 |
| One shared Track-O-View height | 492 | 552 |
| Lower bank top relative to main-left view | 499 | 559 |
| Lower bank width × height | 896 × 290 | **896 × 290, unchanged** |
| Tape Processing | 365 × 290 | unchanged |
| Automatron | 241 × 290 | unchanged |
| Scrub + Master | 278 × 290 | unchanged |
| Lower bank bottom in outer chassis Y | 864 | 924 |
| Remaining outer chassis bottom margin | 77 | 17 |

The lower row is **translated down 60 px**. Nothing inside the unfinished Tape Processing, Automatron, or Scrub + Master panels is resized or rearranged. The corresponding waveform lanes expand with their hardware strips, keeping 1:1 alignment. Existing track knobs receive 6 px larger diameter and their status labels are moved to the lower part of the taller strip. Existing input, PAN, meter, buttons and fader bindings stay intact.

## Files changed
- `style.css` — fixed geometry only
- `index.html` — build label RC180x
- Two legacy unit tests — build label expectations only
- `tests/unit/rc180x-lower-margin-layout.test.js` — 3 targeted geometry/control preservation tests
- This report

## Tests and limitations
- Automated unit suite: **360/360 passed**.
- Chromium attempted but screenshot render timed out; no live visual verification was possible.
- Manual UI verification required: no overlaps, equal lane heights, controls accessible; bottom bank no clipping at bottom of app; EXPANSION and GAMES switch correctly.
- Manual audio verification required: no change intended to audio behaviour.
- No Stage 2 work done.
