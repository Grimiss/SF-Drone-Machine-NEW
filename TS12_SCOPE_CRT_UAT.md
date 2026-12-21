# DM-P06R-PC04-TS12 — CRT boundary correction

- TS11 remains the authoritative base.
- The two moving icons now live in their own canvas-aligned, clipped overlay rather than being positioned in the wider grid parent.
- Every animation frame recalculates the overlay rectangle from the displayed canvas bounds, including parent CSS scaling.
- Drag/throw and collisions continue using the original canvas coordinate system.
- No recorder, audio, DSP, scope layout, or INF/SPEED semantics were changed.
- Windows/Edge UAT: drag and throw each icon toward top/bottom/left/right of the visible CRT, both compact and expanded. Verify the outer edge can reach each boundary and never crosses the bezel. Check INF, SPEED and cassette LED collisions.
