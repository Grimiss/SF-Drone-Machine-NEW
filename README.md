# Sound Factory Drone Machine DM-1649
Independent repository baseline from the approved RC196B FXP10 Graphite Rack UAT ZIP. Serve the repository over localhost or HTTPS and open `index.html`. Windows launcher files from the original build are retained.
The existing four-track tape-loop engine, FX Lab, instruments and UI are preserved. The bundled mikroSEQ remains in place for compatibility; the independent source is now also in https://github.com/Grimiss/mikroSEQ. The original source ZIP remains an untouched rollback. No 3D Studio routing changes have been made yet.
The import excludes generated verification archives, historical unit-test result logs and the large test recording `Assets/test-audio.wav` (supply a local audio file for auditioning). Developer tests are retained where supplied; tests that require omitted fixtures/reports need the original archive. No DSP or GUI changes were made.

## Omitted generated/test files

- UI-TRACK-01-locked-unit-results.txt
- DEV-LAYOUT-02-unit-results.txt
- UI-TRACK-01-unit-results.txt
- Assets/test-audio.wav
- verification/FXP7/browser-check.py
- verification/FXP7/legacy-fx-tests.txt
- verification/FXP7/targeted-results.txt
- verification/FXP4a/browser-isolated-check.py
- verification/FXP4a/offline-audio-results.json
- verification/FXP4a/browser-results.txt
- verification/FXP4a/browser-preview.png
- verification/FX_ARCH_02_AUX/targeted-tests.txt
- verification/FX_ARCH_02_AUX/unit-summary.txt
- verification/FX_ARCH_02_AUX/failed-tests.txt
- verification/FXMD01/browser-isolated-check.py
- verification/FXMD01/file-diff.txt
- verification/FXMD01/offline-audio-results.json
- verification/FXMD01/unit-summary.txt
- verification/FXP2/browser-isolated-check.py
- verification/FXP2/unit-results.txt
- verification/FXP2/offline-audio-results.json
- verification/FXP2/unit-summary.txt
- verification/FXP2/browser-results.txt
- verification/FXP2/browser-preview.png
- verification/FXP6/unit-results.txt
- verification/FXP6/browser-check.py
- verification/FXP6/browser-results.txt
- verification/FXP6/focused-results.txt
- verification/FXP6/panel-fixture-results.txt
- verification/FX_ARCH_02/baseline-failed-tests.txt
- verification/FX_ARCH_02/updated-failed-tests.txt
- verification/FX_ARCH_02/offline-browser.log
- verification/FX_ARCH_02/new-tests.log
- verification/FX_ARCH_02/unit-summary.txt
- verification/RC196B/unit-results.txt
- verification/RC196B/main-preview.png
- verification/RC196B/hardware-preview.png
- verification/RC196B/regression-comparison.json
- verification/RC196B/browser-results.json
- verification/FXP3/browser-isolated-check.py
- verification/FXP3/offline-audio-results.json
- verification/FXP3/browser-results.txt
- verification/FXP3/browser-preview.png
- verification/FX_ARCH_02_MIXER_TAPE/unit-results.txt
- verification/FX_ARCH_02_MIXER_TAPE/failed-tests.txt
- INST01_RC185_unit-results.txt
- verification/FXP8/unit-results.txt
- verification/FXP8/focused-results.txt
- verification/FXP9/http-results.txt
- verification/FXP9/focused-results.txt
- verification/FXP10/focused-results.txt
