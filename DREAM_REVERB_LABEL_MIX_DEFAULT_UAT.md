# FX Lab — DAMPING label and master MIX defaults

Source: DREAM Reverb Tone & Size v2 UAT.

- REVERB control display label changed from DAMP to DAMPING (including accessibility label). DSP and persisted parameter key remain `DAMP` for backward compatibility.
- All four newly initialized FX Labs have a master MIX default of 100%. This does not automatically enable FX Labs or effects.
- Previously persisted FX Lab `mix` values, including 0%, remain unchanged when loaded. Older sessions without a `mix` property default to 100%.
- No change to reverb DSP, other effects, Global FX, recording, transport, cassette geometry or assets.
- Use a new session or tape without saved FX Lab settings to see the new default. Existing saved sessions retain their previous master MIX settings.

Windows UAT: verify all four fresh track MIX displays show 100%; edit/save/reload a 37% mix and confirm it stays 37%; confirm the REVERB slider reads DAMPING and still affects the sound.
