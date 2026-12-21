# RC180bq-dev-offline-proof — NOT a formal checkpoint

Source: RC180bp formal ZIP, authoritative, unchanged. Baseline 644 passed / 0 failed.

## Windows/Edge diagnostic

1. Extract the entire ZIP to a new folder; open `index.html` in Edge.
2. Load or record audio onto TRK1 and TRK2. Prefer a stereo source on one track. For Polyloop, set differing loop lengths.
3. In the bottom-right **RC180bq DEV** panel, tick TRK1/TRK2 (or other populated tracks).
4. Press **RUN OFFLINE BOUNCE PROOF**. Wait for **PASS** or **FAIL** and copy the full result.
5. Repeat with REV, ½ SPEED, Rotation CUSTOM/RND, Auto Mix ON, SPLICE CLEAN and ROUGH. Do not change settings during an active proof.
6. Report any audible anomalies separately; this development build does not provide an audition control.

PASS confirms a genuine OfflineAudioContext returned a stereo buffer with the expected duration and sample rate and the before/after live-state fingerprint matched. It does **not** by itself certify subjective audio equivalence, every effect, or every browser test scenario. For Windows acceptance, repeat the cases above.

## Scope

The development-only scheduler creates a genuine browser OfflineAudioContext. It explicitly selects source tracks, snapshots track/settings metadata, uses existing physicalPlaybackBuffer (which calls authoritative erase-head and SPLICE), existing connectTrackCharacterChain and createTrackPanStage, authoritative Rotation decision functions and a disposable AutoMixEngine. Shorter Polyloops are scheduled as successive independent revolutions; output duration is the longest selected physical loop. Each Rotation pattern starts at position 1 locally. Source PCM and live state are fingerprinted before and after. No global audioCtx swap, live recording, transport commands, AUX returns, destination publication, Save Tape, WAV export, final bounce UI, or Time Stretch.

## Validation

Node baseline: 644/644 passed. Post-change: 686/686 passed, 0 failed (42 focused structural checks). JavaScript syntax passes. Genuine Windows/Edge browser proof is still REQUIRED before formal RC180bq. Chromium automation in this execution environment was blocked by administrator policy, so no browser proof is claimed.

## Limitations

The diagnostic expects a stable source snapshot; changing controls, playing transport or recording during the render may legitimately change the strict live-state fingerprint and cause FAIL. Auto Mix evolution is driven on a 50 ms isolated offline timeline. The diagnostic reports numerical and isolation invariants, not a full listening assessment. No audition control is provided.
