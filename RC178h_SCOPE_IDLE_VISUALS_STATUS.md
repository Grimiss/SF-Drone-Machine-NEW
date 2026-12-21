# RC178h — Oscillifilter and Delometer idle visuals

Minimal visual-only follow-up to RC178g.

- Oscillifilter: keep all four RGBY traces visible as straight, dim horizontal lines when no AUX1 signal is present. When signal is present, retain the sampled waveform and add signal-proportional glow.
- Delometer: display all four RGBY LEDs at fixed idle coordinates when no AUX2 signal is present, using reduced brightness. Active dots continue to use their existing physics and movement.
- Delometer: removed dot-trail rendering and disabled accumulating trail samples.
- No AudioNode, DSP, routing or automation algorithms changed.
- Tests: existing and three new visual-contract tests passed.
- Manual visual and audio verification remains required.
