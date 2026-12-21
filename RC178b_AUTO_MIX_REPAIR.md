# RC178b — Automation control repair

## Root cause
The restored Auto Mix engine required both `state.auto.enabled` and the legacy `state.auto.channel` flag. The RC177a compact panel removed the CHANNEL AUTO control, while default saved states set `channel:false`, so AUTO MIX ON could appear enabled without any parameter movement.

## Repair
- Auto Mix Level/Pan/AUX1/AUX2 eligibility now follows the visible AUTO MIX ON control plus per-parameter eligibility and AUX-zero exclusions, not the obsolete hidden channel flag.
- No change to the musical evolution timings, underlying audio graph, AUX DSP or manual override maths.
- Moved Automation Settings navigation up into the Metronome section heading region. The tabs no longer obscure Tempo/Metronome control values.
- Existing settings matrix and live AUX readouts remain available in the dedicated Automation Settings page.
- Updated build label to RC178b.

## Testing
- All 166 unit tests pass, including a regression reproducing AUTO MIX ON with legacy CHANNEL AUTO false and asserting AUX movement.
- JS syntax checks pass.
- Manual visual/audio check required. Automation only evolves during PLAY, and sends at exactly zero are intentionally excluded.
