# RC180o — Fixed/Polyloop source-duration independence

Baseline RC180n. Scope: protect original PCM duration and physical-loop/source-window separation during mode changes and Track-O-View edits.

Changes: physicalPlaybackBuffer explicitly caps copy length to original.duration-start, selected END and physical capacity, with trailing zero-filled blank tape. Track-O-View selection move/START changes do not resize physical Polyloop; only an explicit END-handle extension can grow its loop duration, up to 120 seconds. Switching Fixed/Poly leaves original PCM, source selection and playback rate unchanged.

Verification: 318 Node automated tests passed, including a mocked PCM 10-second original to 30-second physical loop check. This is not real Web Audio listening verification. Manual UAT: record 10 s in Fixed Loop; check Fixed 30 and Poly 30 both contain 10 s audio + 20 s silence, original pitch; verify only edited Polyloop track splice changes on END drag, moving source window does not change splice, FRS / half-speed remain independent, reverse and save/reload.

Changed application source: fourtrack-wireframe.js, index.html (RC label). Tests updated: tests/unit/rc179a-repair.test.js (build label), rc180m-source-window.test.js, rc180n-poly-reverse.test.js (superseded behavior checks). Added: tests/unit/rc180o-mode-switch.test.js. No Stage 2 DSP, tape-library schema migration, or PCM rewrite.
