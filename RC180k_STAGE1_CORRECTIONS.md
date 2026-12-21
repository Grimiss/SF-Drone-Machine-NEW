# RC180k — Stage 1 corrections

Baseline: RC180j; no Stage 2 work.

- Twelve real physical revolutions per per-track rotation pattern. Existing 8-slot saved patterns expand by repeating their existing boolean sequence; legacy 4X maps to twelve-slot CUSTOM positions 1,5,9.
- All/RND/manual custom retained; each RND click re-rolls and the current pattern remains until that track completes rotation twelve, when it re-rolls again. RND does not reset rotation counters or transport.
- Twelve circular red/green/blue/yellow selectors with separate ON fill and current outline; full-colour TRACK 1–4 headers; 4X buttons removed.
- Layout regression: `.track` retained historical forced height 574px inside the RC180j 494px container; new scoped CSS makes track-strip height match container, retaining the name row.
- Half-speed: reader replacement now snapshots the transport clock at OLD speed *before* flipping the speed multiplier. New track clock anchor is captured without reinterpreting elapsed distance at the new multiplier. Only the changed track's reader is replaced and faded across by the existing AUD-F1 mechanism. No audio graph or recording engine changes.
- FRS/speed-override, physical-loop blank tape, original PCM, sessions and source selection unchanged.

Automated: 289/289 passing, including nine new RC180k checks. Node syntax validated. Tests are source/static and isolated simulated clock tests, NOT manual audio verification.

Limitations: Chromium headless screenshot attempt timed out. Actual visual layout and audible half-speed transitions, especially toggling inside the blank part of the physical loop, require Windows testing. A source that does not occupy the entire physical revolution still correctly outputs silence until its splice; this must not be mistaken for a transport dropout.
