# RC171 — Mic Sim + Speaker Sim Restoration Status

## Files changed
- `fourtrack-wireframe.js`
- `index.html`
- `track-character.js` (new focused DSP parameter module)
- `tests/unit/track-character.test.js` (new focused unit coverage)
- `RC171_MIC_SPEAKER_SIM_STATUS.md`

`style.css` is byte-identical to RC170a; no UI geometry/layout change was made.

## Mature Loopbox reference reused
The pre-Codex Loopbox/common rack uses parallel dry/wet Mic and Speaker Character stages. RC171 adapts that behaviour independently to each of the four current tracks.

### Mic Sim
Per-track parallel chain:
- dry path
- high-pass / low-pass filtering
- peaking presence EQ
- dynamics compression
- wet path
- equal-power dry/wet blend

Character mapping follows the mature Loopbox values used by the legacy shared rack:
- HP: 80 → 200 Hz
- LP: 10 kHz → 7 kHz
- presence: up to +3.5 dB around 2 kHz
- compressor threshold: -16 → -26 dB
- ratio: 1.5:1 → 4:1
- knee 12 dB, attack 4 ms, release 220 ms

### Speaker Sim
Per-track parallel chain:
- dry path
- HP / LP filtering
- presence EQ
- waveshaper saturation (2x oversampling)
- wet path
- equal-power dry/wet blend

Character mapping follows the mature Loopbox values:
- HP: 120 → 350 Hz
- LP: 10 kHz → 5 kHz
- presence centred around 1.1 kHz, up to +4 dB
- nonlinear drive: 0.05 → 0.19

## Four-track adaptation
Each active playback reader owns independent Mic/Speaker nodes for its track. TRK1 settings do not alter TRK2–TRK4. Stereo buffers are processed by stereo-capable Web Audio nodes without intentional mono collapse.

The same per-track Character chain is used by normal playback, SOS playback monitoring, wind readers and live/recorded scrub readers.

## Bypass / gain staging
When a Sim is OFF (or Character is effectively zero), its dry gain is 1 and wet gain is 0. Both processors use equal-power dry/wet blending rather than duplicate full-level dry paths.

Mic feeds Speaker in the established order. This avoids two independent parallel dry feeds being summed directly to the track output.

## Live control / smoothing
Mic/Speaker Character changes now update the currently active per-track nodes in place with AudioParam smoothing. Changing Character or ON/OFF no longer rebuilds the playback source or shared rack merely to update the Sim.

## Recording architecture
RC170/170a authoritative PCM recording is unchanged. Mic/Speaker Sim remains non-destructive playback processing and is not baked into the PCM recording path. Record Level remains on the input/write path.

SOS + CONTINUOUS monitoring continues to use the normal track playback path, so completed published overdub passes hear Mic/Speaker Sim without feeding the processed monitor path back into the recorder.

## Metering
Existing real track meters and Master L/R meters were not replaced. Track playback metering remains after per-track processing/Level/Pan before summing into the common rack, so audible Character changes naturally affect the measured track output.

## Automated validation
- JavaScript syntax: PASS
- Existing 39-test baseline: PASS
- Four new focused RC171 tests: PASS
- Total unit suite: **43/43 PASSING**
- `style.css`: unchanged from RC170a
- Browser Playwright command: still pre-existing misconfiguration (`playwright test` → `unknown command 'test'`)

## Manual audio tests still required
**NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED** for subjective/real-device checks including:
- Mic Character sound and level across full range
- Speaker Character sound/saturation across full range
- Mic + Speaker high settings / gain staging
- stereo image preservation with real stereo material
- real audio interface recording regression
- SOS + CONTINUOUS monitoring with real input
- click/zipper-noise behaviour during rapid Character changes
- long-running node/resource stability in the browser
