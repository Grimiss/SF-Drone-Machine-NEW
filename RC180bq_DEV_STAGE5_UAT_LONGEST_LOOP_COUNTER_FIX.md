RC180bq development checkpoint — Stage 5 UAT longest-loop counter correction

Polyloop counter and physical tape mechanism display use the longest published track loop, rather than Fixed Loop's default 10 seconds. Counter position derives from that longest track's existing authoritative physical position. Each track retains its independent timing. Fixed Loop behavior and transportSnapshot/recording/PCM code are unchanged.

Windows Edge UAT required: 8s and 18s loops => counter cycles 00:00–00:18; confirm both tracks loop independently, SAVE/LOAD preserves lengths; Fixed Loop still displays selected duration. Stage 5 remains open.
