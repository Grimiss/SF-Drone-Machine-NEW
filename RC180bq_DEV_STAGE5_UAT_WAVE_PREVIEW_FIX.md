# RC180bq — Stage 5 UAT waveform preview correction

Development-only checkpoint. The active *new* Polyloop Track-O-View waveform now reads the accepted sequential capture PCM and accepted generated physical-frame count, rendering a growing unwrapped preview. The legacy compatibility circular recorder remains unchanged. On STOP, the existing Stage 5 atomic publication switches rendering back to the completed physical tape. Fixed Loop and established Polyloop continue using the original renderer.

Windows/Edge visual and listening UAT remains required. Browser Playwright execution was unavailable in this environment (`playwright: unknown command 'test'`).
