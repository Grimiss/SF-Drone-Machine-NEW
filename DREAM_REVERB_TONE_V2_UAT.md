# DREAM REVERB — TONE & SIZE ADJUSTMENT (WINDOWS UAT)

Base: Drone_Machine_DREAM_Reverb_Tone_Fix_UAT.zip

Changes (FX Lab REVERB only):
- SIZE 0–100% now maps to the previous 0–90% range, including previous max-90 decay and modulation values. Four-comb fallback similarly limits legacy size mapping to the former 90%.
- COLOUR: wet high-shelf at 2400 Hz widened from -15..+8 dB to -24..+15 dB, smoothly applied.
- DAMP: wet low-pass widened from 18 kHz..1.3 kHz to 19 kHz..350 Hz, and tank damping parameter from 0.035..0.855 to 0.025..0.945. Smoothed changes.
- SIZE, COLOUR and DAMP remain mapped to real Dattorro parameters. MIX/FREEZE unchanged.

Manual UAT: Load recorded audio; AUDITION REVERB. Verify SIZE 100% now behaves like prior build's SIZE 90%. With DAMP at 0%, sweep COLOUR 0–100%; with COLOUR at 100%, sweep DAMP 0–100%. Test FREEZE and overall MIX, then test all 4 tracks and global hall unchanged.

Automated tests: DREAM targeted 6/6 passed. Full unit suite 995 passed / 30 pre-existing failed / 1025 total. JavaScript syntax passed. Windows live audio UAT still pending.

No cassette, global effects, recording, transport, other FX DSP, or artwork modified. Original ZIP remains rollback checkpoint.
