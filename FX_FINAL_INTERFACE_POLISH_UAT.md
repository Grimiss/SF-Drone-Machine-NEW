# DM-1649 — FX Final Interface Polish UAT
Rollback: Drone_Machine_DM1649_FX_Texture_Finish_UAT.zip (unchanged).

- All 17 effect internal IDs remain stable. Display labels Tape Sim and Morpho; compact Mikro Dly track label. Delometer condition removed from UI and XY destinations; stored condition retained for old tapes, NEW remains default. Legacy active CONDITION assignment becomes NONE.
- Recessed silver SOFTEN/SPEED sliders; main AUX and Global scope positions unchanged. Hidden percentage outputs on gesture sliders, retained for AUX track sends. AUX editor controls horizontal; sends in two columns 1–4 and 5–8.
- Track slot status: grey for bypassed or rack disabled, white for active, green for active autonomous gesture. Five equal Filtoscill FILTER TYPE keys. Solid grey travel borders in AUX screens and grey circular Global FX travel indicator.
- All pickers use the same 17-effect category-coloured menu plus EMPTY, without native scrolling, and main AUX pickers use a recessed red readout without arrow. DSP algorithms and tape persistence files not modified.

Checks actually performed:
- Node syntax checks for changed JS; all ten targeted tests pass. Full unit suite: 1120 pass, 39 fail, identities unchanged from rollback; intentional renamed labels and removed CONDITION destination expectations updated.
- Isolated Chromium component checks with actual rack CSS and controller, simulated audio host: all 17 track effects fit at 1600x1000, 1920x1080, 1366x768, 1280x720, 1024x768; all 17 AUX effects fit at 1600x1000, 1366x768, 1280x720, 1024x768. No JS errors. All 18 picker entries present and selection works. Main-panel fixture: all 17 compact names fit 68px track column; grey/white/green computed colours verified; both AUX readouts open catalogue and select Morpho.
- Windows full app/audio, global scope live drawing, CPU stress, tape round trip and actual main-panel geometry remain unverified. No changes to DSP requested or made in this pass.
