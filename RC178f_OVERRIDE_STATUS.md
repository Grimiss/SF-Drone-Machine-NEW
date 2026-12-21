# RC178f — AUTOMATRON Manual Override and Status

Focused follow-up based on RC178e.

- Manual override protection reduced from randomized 16–32 seconds to **5–8 seconds** in the Auto Mix and Auto FX engines.
- Normal Auto Mix interval and Auto FX event scheduling are unchanged.
- Live status displays **ENGAGED · OVERRIDE** when other parameter movements continue during a per-parameter manual override.
- Live status retains **MANUAL OVERRIDE** when protection exists without another active parameter movement, **WAITING** between automated events, **SUSPENDED** for Auto FX during Efexascope ownership, and **OFF** when disabled.
- Restored all visible **AUTOMATRON** spelling, replacing AUTOMA-TRON.
- No changes to sound DSP, AUX ownership, physical tape/recording, or core automation targets.

## Verification
- All 171 unit tests passed, including three focused RC178f tests.
- JavaScript syntax checks passed.
- Desktop GUI and audible manual checks still required.
