# RC174 — AUX1 → Oscillifilter Send / Return Architecture

## Baseline
Implemented from RC173e, the latest successful build, so the RC173e Pinch-Roller nudge is preserved in addition to all RC173d work. The pasted RC174 brief named RC173d, but RC173e is a strict later visual-only correction and was not discarded.

## Previous AUX1 state
The four `osc` AUX knobs were state/UI only. They did not feed any WebAudio routing.

## Selected tap point
AUX1 branches from each playback reader **after Mic Sim + Speaker Sim + Track Level + PAN**, immediately alongside the established track-output meter/dry-rack connection.

This gives:
- genuine current track audio;
- post-track-level behavior;
- post-pan stereo placement;
- REV/FRS/Speed/Scrub naturally inherited from the same playback reader;
- no independent replay source;
- no recorder/input tap;
- no return-to-send feedback path.

MUTE/SOLO are additionally enforced at each send gain, so muted/non-solo-eligible tracks cannot leak through AUX1.

## Shared bus / return
Four persistent per-track send GainNodes feed one shared stereo AUX1 bus. The bus uses modest 0.85 headroom plus a gentle safety compressor, then feeds one shared Oscillifilter processor. One stereo return feeds the existing shared rack input, so Tape DSP, Global Effects and Master remain downstream.

The AUX return never reconnects to AUX send nodes.

## Oscillifilter processor status
The four-track RC173e Oscillifilter was still largely wireframe UI. RC174 therefore does NOT invent a new full model/performance specification.

RC174 establishes a real shared stereo filter processor using the existing visible FILTER / RESONANCE / FILTER BLEND / FILTER ON controls, with the current SWEEP-style clean low-pass baseline. SCAN / VECTOR / CLIP model-specific character and performance recording remain for later UAT/product work.

## Scope
Oscillifilter canvases now use a real analyser on the combined AUX1 bus. With all AUX1 sends at zero (or sent tracks silent), no false synthetic activity is drawn.

## Non-destructive / recording isolation
AUX1 exists only on playback/mix readers. PCM recording and SOS input/write paths are unchanged. The AUX return is not connected to recorder inputs, so ordinary recording and SOS cannot recursively capture the return.

## Persistent graph
The shared bus, analyser, processor and return are created once with the global rack. Knob changes smooth persistent send/filter AudioParams instead of rebuilding nodes.

## Deferred/manual checks
NOT AUTOMATICALLY VERIFIED — MANUAL AUDIO TEST REQUIRED:
- subjective filter sound;
- all one/two/four-track combinations;
- stereo image;
- MUTE/SOLO audibility;
- REV, Fixed Loop, Polyloop, FRS and Scrub listening;
- downstream Global Effects / Master listening;
- SOS no-recursion listening.
