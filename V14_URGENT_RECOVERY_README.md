# DRONE MACHINE v1.4 — URGENT RECOVERY CANDIDATE

## Basis and decision
Recovered from `Drone_Machine_v1_4_Integrated_Eight_Channel_Visual_UAT.zip`, the immediate predecessor of the broken `Drone_Machine_v1_4_Tracks_1_8_Visual_Correction_UAT.zip`. The more conservative `Drone_Machine_v1_4_Phase1_ParallelFX_ClosedLid_UAT.zip` is also preserved as an earlier eight-channel checkpoint.

This recovery **reverses all five application-file changes made in the broken visual-correction build**, rather than trying to fix the missing cassette, transport and knobs with more unverified CSS overrides. It retains the previous eight-channel architecture, shared FX, closed-lid mixer and comet trails.

## Investigated differences
- `fourtrack-wireframe.js`: broken build deleted existing `.eqExtremes` and `.filterExtremes` markup and the AUX send captions, despite the previous interface styling depending on these elements.
- `fxlab-phase1-ui.js`: broken build deleted the text caption for the FX Lab send knob.
- `style.css`: broken build appended 33 lines of high-specificity `!important` overrides for five-column controls, layout, `display`, `visibility`, `position`, and transforms. These compete with established RC180z and other track CSS rules.
- `visual/v14-closed-lid-mixer.js` / `.css`: broken build changed source/scribble labelling and added further `!important` visual rules.
- No changes occurred to index.html, transport/cassette assets, FX DSP or underlying audio engine between these two archives.

The new rules and removed markup are demonstrable regression risk factors. **A sole runtime root cause cannot be proven** because Chromium did not successfully render the application in this environment, so this is a known-good-source rollback candidate, not a fully visually verified fix.

## Test result
The predecessor full Node suite: 1,055 passed, 30 historical failed, 0 new unit failures. The recovered application source files are byte-identical to the predecessor; no new DSP, audio routing, or tape changes.

Attempted Chromium headless at 1672x941 against the broken build; timed out without a screenshot. Do not treat screenshots as verified. Browser console, cassette appearance, lid open/closed geometry, knobs, transports, visual scope and Windows audio require local Chrome/Edge UAT.

## Windows UAT (priority)
1. Start `START_DREAM_TEST.bat`; confirm cassette, transport symbols, EQ/FILTER/FILTOSCILL/DELOMETER/FX LAB knobs on Tracks 1–4.
2. Close lid: check Tracks 5–8 four-strip mixer. Open lid: check original EXTRA CONTROLS. Toggle several times with audio playing.
3. Open single shared FX Lab from an EDIT button; verify six parallel FX and the six-ball comet trails.
4. Test playback STOP/PAUSE and recording; test send and return levels.
5. Capture screenshots at 1672x941 for comparison.

Do not promote this candidate as visually fixed without screenshots. Do not merge or overwrite existing builds.

## Deferred
The desired clean five-header arrangement `EQ / FILTER / FILTO / DELO / FX LAB` and newer cosmetic closed-lid treatment are **not safely re-applied** in this recovery ZIP. Reapply them only after obtaining rendered-screen evidence and in small stages. No further redesign is included.
