# FX Lab v1.2 — Mono Input and Post-Bypass Output Fader UAT

## Scope and root causes

1. INPUT right meter dark with mono audio: the meter was attached to a two-channel splitter downstream of a GainNode that inherited the mono source channel count. Channel splitter output 1 was therefore silent. `fxlab-phase1.js` now configures the existing FX Lab input GainNode for explicit 2-channel speaker interpretation, allowing genuine Web Audio mono-to-stereo upmix **before** both analysers and processing. Stereo channels remain independent. This does not add a panner and does not move track PAN.
2. OUTPUT LEVEL inactive with LAB OFF: the prior graph connected `postFx` (then containing the output-gain control) only to the effects-active branch, while the clean bypass connected directly to output. A single `outputFader` GainNode is now downstream of both the active and bypass branches and upstream of the existing OUTPUT meter taps. LAB OFF bypasses six effects, not output gain.
3. Displayed -21 dB: `outputLevelDb` is preserved in session data; -21 dB may be an explicit stored value. New instances default to 0 dB. No existing stored level was forcibly changed.

## Verified signal flow

Track playback -> existing track character EQ/filter -> FX Lab INPUT (explicit stereo upmix of mono) + INPUT stereo metering -> six modules OR clean bypass -> shared OUTPUT LEVEL fader -> OUTPUT stereo metering -> track LEVEL -> track PAN/BALANCE -> track mix / existing AUX and Global FX.

The existing track PAN remains **after** FX Lab. The INPUT meters therefore cannot represent post-PAN movement. Moving PAN would change established DSP sound and was deliberately excluded. No second panner or fake meter values were added.

## Files changed

- `fxlab-phase1.js`: two-channel upmix at input, shared post-bypass output gain connection and smooth fader target.
- `tests/unit/fxlab-v12.test.js`: added independent graph/fader and stereo config tests.
- `tests/unit/fxlab-v12-meter-routing-correction.test.js`: updated prior routing assertions to test the approved new post-bypass graph.
- `tests/browser/fxlab-v12-mono-fader-audio.spec.js`: new browser test using actual OfflineAudioContext samples, mono and stereo, bypass ON/OFF and -inf/-6/0/+6 dB output.
- This document.

No DSP algorithm modules, graphical styles, asset files, Global FX, tape recording or transport were changed.

## Test results

- Unit suite: **1,029 passed, 30 existing failures, 0 additional failures**, 1,059 tests total.
- Focused v1.2 tests: **10/10 passed**.
- Syntax checks: passed.
- Chromium audio rendering in the current container: **not verified** (headless browser stalled). The new Playwright browser audio test must be run on a Windows development environment; do not treat it as passed until executed.
- Windows speaker listening and live GUI metering: **pending**.

## Windows UAT procedure

1. Extract the whole ZIP and launch with the existing `START_DREAM_TEST.bat` (local server). Keep the previous ZIP as rollback.
2. Load a real MONO source. With track PAN centred, open FX Lab: both INPUT L/R meters should show the same peak pattern. Stereo input with different L/R audio should show independent measurements.
3. With LAB OFF and all modules effectively bypassed: fader at `0 dB` should be unity, at `-6 dB` about half amplitude, at `+6 dB` about double, at `-inf` silent. OUTPUT L/R meters should follow the fader.
4. Repeat at LAB ON with all modules OFF. Turn a module ON and verify gain control still affects audio and meters.
5. Switch tracks and confirm their fader/master states remain independent; save and reload to confirm output level persistence.
6. For automated browser audio checks on a developer machine with Node and Playwright installed, from the application folder run `npm install` (if needed) and `npx playwright test tests/browser/fxlab-v12-mono-fader-audio.spec.js`. This executes real Web Audio offline renders, not UI-only assertions.

### Known limitation

The INPUT meters show audio at the FX Lab input, **before existing track PAN/BALANCE**. They do not represent post-pan movement. The post-pan requirement requires a separately approved routing or additional measurement strategy; this UAT intentionally does not change track PAN order or effect sound.
