# RC190 – Hybrid oscillator audio correction
Derived from RC189. Original archive unchanged. Only synth DSP, hybrid preset defaults, generated instrument HTML/manifest and regression tests changed.

Hybrid mode applies level-dependent mixer headroom, a linear signal path at DRIVE=0 (except the explicitly nonlinear BITE filter and extreme-level safety knees), intentional drive at higher settings, and smooth transition between legacy and hybrid processing. Ageing retains pitch/tone/voice variations but no longer forces saturation in hybrid mode. Hybrid factory presets now default to DRIVE 8 and master 60; legacy factory presets unchanged. Existing saved user patches retain their settings.

Offline tests: 17% and 29% levels, sine/ANALOG mix, ageing 0/30: relative RMS superposition error below 0.00001 (observed ~3.5e-8). All eight families tested at full oscillator levels with eight notes, finite/bounded output. DRIVE 80 alters output. Four-note legacy analogue reference rendered bit-identically to RC189. Full unit suite: 1133 pass, 39 fail, 1172 total. Three new tests pass. No additional failing tests by count.

Windows UAT: load Warm Ambient, disable drive, compare OSC1+2 with OSC3 on/off; blend OSC3 with either analogue oscillator at 29%, 60%, 100%; try all families, sustained chords and intentional DRIVE. Check transition clicks, perceived volume, filter resonance, and all ten hybrid presets. Real-time AudioWorklet, listening tests and CPU load not verified. Nonlinear filter/FX and extreme peaks may still intentionally saturate.
