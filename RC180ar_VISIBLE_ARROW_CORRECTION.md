# RC180ar — Visible Track-O-View Direction Arrow

Starting checkpoint: RC180aq (derived from RC180ap; splice/WAV-import branch, not Hot ARM branch).

Windows UAT found no direction arrow. Source review confirmed the arrow markup and CSS were attached to `#integratedTos .tosBuiltHead`, whose parent is hidden during normal four-track operation via the existing `.integratedTos:has(.tosEditor.hidden){display:none!important}` rule. The visible Track-O-View in this layout is the dynamically constructed `.rc180rSharedScreen`.

Correction: append one copy of the original outlined SVG direction-arrow mark to the **visible shared screen**, before the existing four track lanes. Place it in the screen's top strip to the left of the stationary yellow playhead. No audio engine, waveforms, scrolling, tape clock, playback, SPLICE, CLEAR, geometry, or recording changes.

Changed: `fourtrack-wireframe.js` (visible-screen arrow DOM), `style.css` (position and white SVG outline), `index.html` (checkpoint label), the five label-only unit-test fixtures that checked the previous checkpoint's literal build name. Report added.

Verification: `npm run test:unit` — 409 passed, 0 failed. ZIP integrity to be checked after packaging. Manual Edge visual confirmation remains required.
