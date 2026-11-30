# Transformation Rules

Apply these rules to `craft`, `humorphize`, and every refine command.

## 1. Start from behavior

Before editing, state:

- The current tool behavior.
- The intended teammate behavior.
- The human's role before and after.
- The evidence that will prove the change.

Do not begin with component styling or copy changes unless the command is specifically `voice`.

## 2. Inspect the whole behavior path

Read enough code and state to cover:

- Entry or initiation.
- Work in progress.
- Human steering or revision.
- Completion and evidence.
- Failure or uncertainty.
- Memory or continuity where relevant.

Do not patch one visible state while leaving the surrounding interaction contradictory.

## 3. Preview broad changes

For `humorphize` and any transformation that changes ownership, autonomy, permissions, or the primary flow:

1. Present the proposed division of labor.
2. Name consequential behavior and safeguards.
3. Ask for confirmation.
4. Then edit.

Small, clearly requested local refinements do not require a second confirmation.

## 4. Preserve product coherence

- Reuse the project's components, tokens, state management, and service boundaries.
- Add an abstraction only when it represents real teammate behavior or removes meaningful duplication.
- Keep controls familiar. Humorphic behavior does not justify strange interface mechanics.
- Keep AI identity explicit.
- Do not introduce a mascot, avatar, or chat panel unless the product context specifically supports it.

## 5. Design initiative with restraint

For proactive behavior, define:

- Signal: what the teammate noticed.
- Threshold: why it acted now.
- Bounded action: what it can safely do before asking.
- Interruption policy: when it surfaces versus waits.
- Reversal: how the human changes or undoes it.

## 6. Make adaptation inspectable

For adaptive behavior, define:

- What is remembered.
- Who the memory belongs to: person, team, project, or organization.
- How feedback changes future behavior.
- How the human inspects, corrects, or removes memory.
- What happens when context is stale or conflicting.

## 7. Earn trust through the action

For consequential behavior:

- Show sources, assumptions, steps, and checks at appropriate depth.
- Distinguish staged, simulated, and real actions.
- Request the smallest necessary permission.
- Verify before irreversible change.
- Preserve an undo, rollback, or escalation path.

## 8. Keep the human's work meaningful

Move mechanics, synthesis, monitoring, and coordination to the AI. Keep standards, direction, judgment, empathy, creativity, taste, and organizational authority visibly human unless the product context says otherwise.

Do not leave the human as a repetitive approval gate.

## 9. Verify behavior, not just code

After editing:

- Run relevant tests, build, or type checks.
- Exercise the changed flow when a runtime is available.
- Check default, loading/working, success, failure, revision, and recovery states relevant to the change.
- Compare against the original finding.
- Label remaining behavior as Demonstrated, Supported, Claimed, or Missing.

## 10. Report concisely

Return:

1. What teammate behavior changed.
2. What files or artifacts changed.
3. What was verified.
4. What remains unsupported or deferred.
