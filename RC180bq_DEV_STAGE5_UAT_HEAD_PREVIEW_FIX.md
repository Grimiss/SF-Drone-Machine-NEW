# RC180bq — Stage 5 UAT stationary-head waveform preview correction

Development-only. During initial new Polyloop recording, Track-O-View reads accepted sequential PCM and scrolls its visible recording history LEFT beneath the stationary yellow head at 50%. The display uses a fixed pixels-per-second presentation scale (not a recording clock or physical loop length). There is no wrapping or completed-loop visual before STOP. Existing STOP/ACK, capture PCM, capacity, atomic publication, established Polyloop, and Fixed Loop paths are untouched.

Unit tests: 870/870 PASS. Windows/Edge visual/audio UAT required. RC180bp remains authoritative.
