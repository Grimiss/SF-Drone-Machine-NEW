# RC180b — Reel sprite, Tape Attack ship and shared background cleanup

- Redrew the Reel Attack sprite as a solid coloured circular tape reel with three curved openings and a circular centre hole.
- Reuses Tape Attack’s existing `#alienDrawPlayer` sprite drawing function.
- Changed only the Reel Attack player’s visual width/height to match that renderer. Movement, shooting and audio integration remain unchanged.
- Removed the three user-identified baked-in artefacts from the shared `Assets/tape-arcade-block-reference.png` image: white dotted diagonal, cyan bar, white vertical remnant. All three games use this corrected image.
- Retains 36 reels (6 × 6) and the weighted 1/2/3 simultaneous swoop selection.

Manual desktop visual and gameplay verification is still required.
