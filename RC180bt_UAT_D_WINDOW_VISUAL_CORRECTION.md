# RC180bt — UAT D physical window visual correction

Previous UAT acceptance: A, B, C, E, F and G PASS. Only D needs retest.

EDIT for Polyloop material exceeding 120 audible seconds: full current-speed material labelled on a source-relative timeline; cyan movable physical window indicates the <=120-second playable region. Window can be dragged, or moved via keyboard arrow/Home/End when focused. Source selection and authoritative original PCM remain unchanged.

No recorder / Time Stretch DSP / Fixed Loop changes.

Unit tests: 849 pass; eight pre-existing missing-historical-ZIP dependencies fail (same identifiers as baseline); zero new failures.

UAT D: Use source about 90 seconds at HALF SPEED (about 180 seconds audible); confirm label and waveform indicate full material and cyan window occupies ~two-thirds; move cyan window to the right until it selects source 30–90s; play, return to FOCUS, verify anchor remains source 30s and resulting revolution ~60s; re-open EDIT to confirm the preserved source outside the window.
