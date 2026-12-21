# RC180bq Stage 5 — Growing Polyloop counter UAT

Display-only correction: while capturing a new Polyloop, the counter grows from accepted PCM frames without the legacy 10-second wrap. A shorter capture does not displace the published longest-loop counter; a longer capture takes over after passing it. After STOP, normal published longest-loop timing resumes. Fixed Loop, PCM, splice DSP and recorder protocol unchanged.

Automated unit regression: 879/879 passed. JavaScript syntax passed. Browser tests unavailable in this runtime (`playwright test`: unknown command `test`); Windows Edge UAT still required.

UAT: first empty Polyloop record >10 seconds and verify no counter wrap; stop/play and confirm recorded length; add shorter track and verify existing longest counter; record a longer track and verify counter extends after prior maximum; stop/play, save/load and verify longest loop; verify Fixed Loop.
