# FX Lab Phase 1 — Windows UAT correction 1

- Replaced nested `header` tags in test editor because Sound Factory global `header` CSS absolutely positioned these headings outside the modal, hiding effect names and ON/OFF buttons.
- FX LAB title and master power/MIX are now always visible.
- Each of the six DSP panels has a prominent effect name, ON/OFF and AUDITION button.
- AUDITION enables the selected track Lab, sets master mix to 100%, and enables exactly the chosen effect so its signal can be compared with bypass during **recorded-track PLAYBACK**.
- Standard toggles retain independent combinations; AUDITION is just a test shortcut.
- FX Lab remains bypassed by default for legacy safety. Effect parameter movement alone does not enable a bypassed effect.
- Audio graph and recorder paths are unchanged in this correction.
- Verify actual audible changes in Windows. This fix addresses the previously invisible effect activation controls, not a proven issue with all six DSP engines.
