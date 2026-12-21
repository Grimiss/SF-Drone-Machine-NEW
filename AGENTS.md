# Sound Factory --- Codex Agent Rules

## Authority

Treat `MASTER_SPEC.md`, the files under `specs/`, `MILESTONES.md`, and
`tests/ACCEPTANCE_TESTS.md` as the authoritative implementation brief.
Existing tested behaviour is authoritative unless the specification
explicitly changes it.

## Non-negotiable rules

-   Preserve the locked Sound Factory shell geometry: fixed 5U module
    bay, common bottom rack, right-hand module selector,
    frame/boundaries.
-   Do not redesign product behaviour, labels, routing, DSP semantics,
    or module concepts without an explicit specification.
-   Never silently resolve a genuine product ambiguity. Record it as a
    blocker. Continue independent approved work if safe.
-   Preserve existing working Loopbox and Oscillatron behaviour except
    for explicitly specified changes.
-   Behaviour preservation outranks code-size reduction.
-   Keep DSP, session/state, routing and module logic platform-neutral.
    Isolate platform-specific audio devices, permissions, file
    dialogs/paths, packaging and windowing behind adapters/interfaces.
-   Inactive modules retain full state/private experiments but do not
    keep processing audio unnecessarily.
-   Shared Delay/Reverb tails must not be destroyed by routine
    STOP/PAUSE/scrub/splice/loop-wrap/module-source reposition
    operations where the specification says tails persist.
-   Do not remove code/state/assets merely because they appear unused.
    Establish reachability and specification relevance first.
-   Do not make destructive migrations without a reversible checkpoint.

## Working method

1.  Read only the specs relevant to the current milestone plus this
    file.
2.  Before coding, state the files/subsystems expected to change.
3.  Implement the smallest coherent milestone.
4.  Run available automated checks plus milestone acceptance tests.
5.  Fix implementation regressions before checkpointing.
6.  Create a Git checkpoint/commit only when the repository is in a
    coherent recoverable state.
7.  Produce a checkpoint report: completed work, tests/results,
    deviations, known issues, blockers, commit identifier, and next
    approved task.
8.  A successful checkpoint is NOT an approval gate: continue
    automatically to the next pre-approved milestone.
9.  Stop only when further work requires an unresolved product decision,
    risks locked behaviour, or repeated test failure cannot be safely
    resolved.
10. If one milestone is blocked, continue independent approved work only
    when it cannot prejudice the blocked decision.

## Optimisation policy

-   Prefer efficient maintainable implementations from the outset.
-   Avoid speculative micro-optimisation.
-   Establish a measurable baseline before significant optimisation.
-   After optimisation, rerun regression/acceptance tests and report
    measured change.
-   Reject optimisations that alter audible behaviour, state/session
    compatibility, Working Loop semantics, required tails, or UI
    behaviour.
-   Significant optimisation work gets its own reversible checkpoint.

## Model/allowance policy

Repository instructions do not authorize automatic model escalation. Use
the model selected by the user. If a task appears to require
substantially deeper reasoning or repeated attempts are failing,
checkpoint/report rather than assuming permission to switch models or
consume a more expensive allowance.
