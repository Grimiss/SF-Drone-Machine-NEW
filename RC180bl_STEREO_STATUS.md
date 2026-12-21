# RC180bl — Stereo Track Architecture & Automatic Track-O-View

## Starting checkpoint and scope
- Authoritative input: Sound_Factory_RC180bk_Normal_Tape_Fade_Preview_Windows_UAT.zip
- ZIP integrity: PASS (304 entries); HTML title and visible label: RC180bk.
- Complete pre-change Node baseline: 516 passed, 0 failed.
- Implementation: stereo-capable track playback, stereo balance for two-channel sources, mono/stereo waveform presentation.
- Internal Bounce: NOT implemented. No new recording architecture, transport clock, PCM writer, source edit, or global rack changes.

## Verified source findings
- Authoritative `trackAudioBuffers[i]` are AudioBuffers that can contain 1 or 2 channels.
- `physicalPlaybackBuffer()` creates the derived buffer with `original.numberOfChannels` and copies/reverses each channel independently; its source gain/fade processing iterates channels.
- Track TILT EQ and FILTER use stereo-capable Web Audio BiquadFilterNodes; the existing chain is unchanged.
- Normal TAPE VIEW `drawWaveToCanvas()` previously read channel 0 only.
- EDIT preview `drawInlineEditedSourceWave()` still reads channel 0, intentionally unchanged because the request focuses on Track-O-View.
- Existing playback, wind and scrub created StereoPannerNode unconditionally, causing stereo crossfeed at PAN extremes.
- Save Tape and session persistence already retain channel arrays; unchanged.
- Live recording and WAV import were not rewritten. Stereo input modes already exist in the current recorder.
- AUX1/AUX2 and shared rack were not changed. They remain connected to post-PAN output; stereo wet-path quality still needs Windows testing.
- Stereo channel count is retained for dual-mono material. Only presentation is classified.

## Implementation
- `sourceChannelPresentation()` computes sampled L/R RMS difference and signal RMS, classifying two-channel data as dual-mono when diff RMS <= max(0.00015, signal RMS * 0.01).
- Classification is cached per immutable AudioBuffer in a WeakMap; source replacement naturally invalidates it.
- Moving normal TAPE VIEW uses one trace for mono/dual-mono and independent channel-0/1 traces for genuine stereo, vertically stacked in the same lane.
- Both channels use the same source selection, Source Gain, Fade In/Out, REV, physical tape position and scroll geometry. The immutable raster cache remains independent of transport phase.
- `createTrackPanStage()` uses native StereoPannerNode for one-channel buffers. For two-channel buffers it routes channel 0 and 1 through independent gains and a ChannelMergerNode, with centre (1,1), full left (1,0), full right (0,1), and linear attenuation of the opposite channel. It is used for normal playback, wind and scrub. Automatron and manual PAN continue writing the existing `.pan.value` interface.
- For *two-channel dual-mono* PCM, PAN uses the two-channel balance path to preserve centre gain and both original channel arrays; dual-mono classification is strictly visual. For *one-channel mono* PCM, PAN remains the original mono panner.
- No new stereo UI switch, track geometry or channel metadata was introduced.

## Protected code audit
Byte-identical functions: `physicalPlaybackBuffer()`, `transportSnapshot()`, `pcmRecToBuffer()`, `writePcmFrame()`, `drawInlineEditedSourceWave()`, `startTrackRecording()`.
No changes to recording, audio source PCM, EDIT source coordinates/indicator, source gain/fade DSP, normal tape transport, REV timing, FRS, Rotation Pattern, AUX controls or Games Mode ownership.

## Modified files
Production: `fourtrack-wireframe.js`, `index.html` (version only).
Tests: seven version-label assertions updated to RC180bl; `rc180ao-wave-clear.test.js` adds the new classifier dependency to its isolated VM harness; `rc180av-input-live-wave.test.js` changes the old full-height-only assertion to the equivalent per-channel lane-height assertion.
New: `tests/unit/rc180bl-stereo-presentation.test.js` (14 focused tests).

## Tests and limitations
- Baseline: 516 passed, 0 failed.
- Final: 530 passed, 0 failed.
- Playwright browser regression: NOT EXECUTED — TEST INFRASTRUCTURE UNAVAILABLE (required @playwright/test 1.55.1 not installed).
- No live Web Audio hardware/browser measurement; Windows UAT mandatory.
- Potential follow-up: EDIT preview remains a single channel-0 waveform; two-channel dual-mono uses BALANCE, not mono-panner, intentionally to preserve centre gain. No bounce work.

## Deferred
- Internal Bounce entirely deferred.
- No modifications to protected recorder, WAV import, AUX effects, physical tape engine, Source Edit or persistence.
