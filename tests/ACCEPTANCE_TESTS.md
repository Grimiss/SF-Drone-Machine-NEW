# Sound Factory --- Acceptance Test Catalogue

These are behavioural acceptance requirements. Add automated tests where
technically practical; otherwise record a deterministic manual test.

## Baseline/regression

-   Existing known-good app loads and principal modules remain
    selectable.
-   Locked shell geometry is not materially changed by architecture
    work.
-   Loopbox locked controls/behaviour are not silently removed.
-   Oscillatron existing working controls remain functional after
    performance-lane split.

## Oscillatron

-   Scope, Filter and Pitch performance lanes can be recorded
    independently.
-   Clearing Scope does not clear Filter or Pitch.
-   Clearing Filter does not clear Scope or Pitch.
-   Clearing Pitch does not clear Scope or Filter.
-   Saved lanes can play together.
-   Undo/state changes are lane-local where specified.
-   Scope modulation is bipolar around current shared-rack baseline.
-   HOLD/POLY3 latching survives regression checks.
-   Tape splice animation remains phase-synchronised.
-   CLIP does not exhibit an unintended gross level mismatch.

## Working Loop

-   Working Loop changes only on explicit commit.
-   Original source survives commits.
-   Current and previous committed Working Loop states are recoverable.
-   Private module edits do not silently alter Factory Working Loop.
-   SOURCE/MODULE/FULL produce observably correct scope of render/state.
-   Working Loop remains within ≤60s concept.

## Module switching

-   Uncommitted-change switch offers Commit / Leave Uncommitted /
    Cancel.
-   Leave Uncommitted preserves private module experiment.
-   Returning restores module state.
-   Inactive module ceases unnecessary processing.
-   Shared rack state persists.

## Long source

-   Long source remains intact.
-   Create New Working Loop permits explicit ≤60s section selection.
-   It does not silently use first 60 seconds.
-   Provenance/selection can be revisited.

## D84M

-   Working Loop can route to CH1/2/3/4/CH1&2/CH3&4.
-   Stereo loop can feed a single stereo-capable D84M channel.
-   COMMIT LOOP does not destroy unrelated D84M channel state.
-   COMMIT MIX creates stereo Factory Working Loop from complete D84M
    mix.
-   Factory core is not globally converted to four-channel.

## Performance Capture

-   Capture is not constrained to Working Loop duration.
-   Module switching is disabled during active capture.
-   Captured output includes active module + shared rack + master.
-   Tail capture defaults ON.
-   STOP allows Delay/Reverb tail to complete/fade cleanly.
-   Tail preference OFF prevents extended tail capture as designed.
-   WAV output is valid.

## Session

After save/reopen restore: - original source, - current + previous
Working Loop, - active module, - every used module state, - private
uncommitted module state, - shared rack, - D84M extra channels, -
routing/assignments, - Working Loop provenance.

## Optimisation

For every significant optimisation: - record baseline metric, - make
isolated change, - rerun relevant regression suite, - record resulting
metric, - reject if specified audible/state/UI behaviour changes.
