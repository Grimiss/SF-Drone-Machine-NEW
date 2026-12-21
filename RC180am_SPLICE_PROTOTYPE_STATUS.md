# RC180am — Recording-path safety audit and unified physical splice audition prototype

**AUTHORITATIVE INPUT:** `Sound_Factory_RC180ae.zip` (never modified). **OUTPUT:** `Sound_Factory_RC180am_Splice_Prototype.zip`. The `RC180am` sequence follows the already-used `RC180af` through `RC180al` names, but this is a **branch from RC180ae**, not an upgrade based on RC180al. **Status:** prototype / manual Windows audio UAT required. This is not a clean-recording fix for the separate RC180al line.

## Part A — Phase 1 completed first, source-read-only: PASSED

The actual `fourtrack-wireframe.js` path is:

`getUserMedia({echoCancellation:false, noiseSuppression:false, autoGainControl:false})` → `MediaStreamAudioSourceNode` → `inputSplitter` → selected input channel(s) / optional channel merger → dedicated per-track `recordGain` → `AudioWorkletNode('sf-4track-recorder')` → `processor.port.postMessage({channels,frameTime:currentTime})` → `writePcmFrame()` → `rec.pcm[c][physical tape index]` → `pcmRecToBuffer()` → **`trackAudioBuffers[i]` (authoritative original PCM)**. The `frameTime` sent by the RC180ae worklet is in seconds and ignored by this legacy writer; it is not an input from a processed output node. Recording gain, PCM resampling/placement, and SOS additive write are intentional *before* original PCM.

Separate output/monitor path: `trackAudioBuffers[i]` → `selectedSourceBounds` / `physicalPlaybackBuffer` → `loopProcessedBuffer` / `splicePlaybackBufferPort` (derived playback buffer) → **one normal looping `AudioBufferSourceNode` per track** → `connectTrackCharacterChain` (per-track Tilt EQ + bipolar HP/LP filter) → per-track rotation/level/pan → AUX1/FILTOSCILL and AUX2/DELOMETER sends, track meter and shared rack input → Tape Type (`typeLow/typeHigh`, saturation/compression), Tape Condition (`cond*`, dropout/noise), AGE/Hiss/W&F character (`age*`, modulation), MIC SIM (`machineMic`), SPEAKER SIM (`machineSpeaker`), Global FX (Tremolo/Delay/Reverb/Phaser/Width), master tone and level → audio output. AGE has its original live rack stage, not a PCM write operation.

| Processor or group | Ordinary recording classification | Notes |
|---|---|---|
| Tape Type, Tape Condition, Tape Character/Hiss, AGE | **B — derived playback/output only** | Live rack, not connected to recording splitter |
| MIC SIM and SPEAKER SIM | **B — derived playback/output only** | Chain after `charGain`; not connected to per-track recorder |
| Global Effects, Master Tone/Level | **B — derived playback/output only** | Post-reader rack processing |
| Per-track EQ / bipolar Filter | **B — playback only** | `connectTrackCharacterChain()` after the playback source |
| AUX1/FILTOSCILL, AUX2/DELOMETER | **B — playback-derived return only** | Sends tap the post-track output and return to rack input, not `inputSplitter` |
| AUTOMATRON | **B — controls, not PCM routing** | Modulates state/mix parameters; no record-buffer write |
| Splice and Erase Head playback effect | **B — derived playback buffer only** | `physicalPlaybackBuffer` reads original PCM, allocates derived buffer; no writeback to `trackAudioBuffers` |
| Input record gain and SOS | **A — intentional recording operations** | Record gain precedes AudioWorklet; SOS adds captured PCM to stored tape samples |
| BOUNCE FX TO TAPE | **Not a functioning C path in this baseline** | Its UI sets destination name/status but does not connect rack output to a recorder or render processed audio to tape. Preserve existing behaviour; do not claim functional audio bounce. |

**Generation-loss finding:** Ordinary in-app record and SOS do not recursively feed the Rack/Machine Character output into the stored track PCM. External acoustic/electrical loopback is outside this source audit and can still be captured physically if a user routes it to their interface. No unintended D-class feedback path is present in the traced internal graph. **Phase 1 passed. No Phase 1 production edits.**

## Part B — Phase 2 splice DSP foundation

**Files altered/additions:** `fourtrack-wireframe.js` (splice function wrapper and prototype dev API only), `index.html` (loads module), new `splice-foundation.js`, two focused unit tests, this report and `RC180am_WINDOWS_SPLICE_UAT.md`. No recording, tape transport, Track-O-View, mixer, original PCM or playback-reader implementation changed.

- `legacySplicePlaybackBufferPort` is the original splice processor, preserved as the creative reference. Original GOOD/OKAY/BAD quality, angle 45°/90°, local resampling/flutter/dulling/loss/thud remain available. `splicePlaybackBufferPort` is the **single existing physical-splice entry point**, now opt-in dispatching to the prototype; default disabled means RC180ae playback behaviour is unchanged.
- New local C1 Hermite seam equalisation on cloned channel arrays, with unchanged sample count; both edge value and modelled first derivative are matched without moving the physical splice. No randomness in CLEAN. Rebuild always begins from original PCM through existing source-window and physical-buffer creation.
- **LENGTH:** 2–200 ms *prototype control*; clamp to at most 10% of physical derived-buffer duration and at least two samples (short physical loops clamp accordingly). Final range and curve are not locked. Physical model uses a fixed region of derived-buffer samples, audible time increases at slower playback. Audible model scales samples with the effective playback factor; choose interactively, not locked.
- **CHARACTER:** 0–100; original quality amount is driven continuously across its range. It reuses existing 45°/90° processing, rather than deleting angle modes. At 0 CLEAN there is no creative legacy treatment; 25 subtle; 50 medium; 75 strong; 100 full legacy rough reference. The original legacy processing contains stochastic defects, but prototype mode supplies a deterministic PCM-derived seed on each rebuild so irrelevant redraw/rebuilds cannot randomize the sound.
- **MIX:** 0–100; at 0 it is CLEAN-only, not raw clicks. Creative branch weight = `(mix/100)*(character/100)`; 25/50/75/100 produce rising creative contribution. Mandatory CLEAN continuity processing runs on the final mixed derived buffer. Thus WET is intentionally still protected against a naked digital click.
- **Case A:** source material outside source window is preserved and *not used* by current prototype; minimum coherent approach based on selected derived physical buffer only. **Case B:** filled exact loop is joined by local endpoint/slope matching. **Case C:** source recorded for 10s on 30s physical loop leaves full 20s blank; CLEAN fades *into* the head without pulling source END over the blank; creative branch zeros out the blank region. No shortened revolution or early repeat.
- **Stereo:** same splice sample location/length/transition parameters both channels, audio samples remain channel-specific. **REV:** existing pre-splice reversal is preserved. **FRS/½ SPEED:** existing derived-buffer/player rate pipeline is unchanged. **Polyloop:** per-track physical playback buffers and eligibility `tr.splice` respected.
- **Derived buffer invalidation:** changing prototype controls via the developer API invokes the existing `startPlaybackTrack()` for each populated track while PLAYING (rebuild from original); no additional real-time splice-boundary scheduler or second reader was introduced. Disable restores original RC180ae processing.
- **Persistence:** *deliberately not modified*. Prototype state is runtime/developer-only and defaults to disabled on each open; old tape/session files load using original parameters. Final product migration defaults are therefore RC180ae's existing quality/angle/mix; LENGTH 40 ms / CHARACTER 0 / MIX 0 / physical model are applied only after explicitly enabling the prototype. User must re-enable prototype after page reload. This is a test foundation, not final controls.
- **No authoritative PCM writes** in the new processor; derived buffer length, channel count, filled region and intentional blank are preserved. No additional tape clock, playback architecture or splice boundary.

## Automated evidence

- RC180ae existing test suite: **383 tests** (395 total minus the 12 focused additions).
- New focused tests: **12**; exact-length 40/80 Hz mismatched joins, 2/25/75/150ms lengths, deterministic CLEAN, PCM immutability, fractional speed model, stereo, transient outside processed region, 30s physical with 10s source and 20s blank, 25-point CHARACTER × MIX integration matrix, deterministic WET, time/channel count and finite-sample assertions.
- Full suite: **395 pass, 0 fail** (`unit.log`). JavaScript syntax checks passed.
- **Not tested:** actual Windows audio interface, subjective bass smoothness/transients, output audible clicks, production browser/audio graph and Playwright browser tests. `npm run test:browser` exits with `error: unknown command 'test'` (Playwright CLI not installed/functioning in this environment). Do not confuse unit simulation with live audio.

### Model A/B technical comparison

For 48 kHz and nominal 100 ms length, the model at source speed 1× uses 4,800 samples. At effective ½ speed, **physical model** retains 4,800 samples (200 ms audible), whereas **audible model** uses 2,400 samples (100 ms audible). FRS and track ½ speed are used as existing effective playback-speed inputs. **Recommendation for audition:** compare both; physical model is better aligned with the tape metaphor, but no sonic winner is declared.

### Remaining sonic / product decisions

Manual audio audition is required before selecting final LENGTH maximum, taper and clamping curve, CLEAN character, expressive ROUGH range, good/okay/bad and angle migration, audible-time versus physical-tape length. Current Hermite CLEAN may alter timbre inside its short correction region; waveform smoothing of difficult joins is not guaranteed to be perceptually transparent. Prototype branch may introduce intentional audible rough artefacts. This implementation is **not** a correction for the separate newer RC180al basic recording PCM corruption investigation.

**STOP:** No final UI, no Track-O-View changes, no stable waveform changes, no source-edit redesign, no next checkpoint automatically.
