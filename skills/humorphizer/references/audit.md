# Audit

Perform a read-only implementation review. Audit whether the project can support the teammate behavior it presents or promises.

## 1. Establish promised behavior

Read `TEAMMATE.md`, the latest critique, specifications, and visible flow. List the behaviors the product claims across the eight dimensions.

## 2. Trace implementation support

Inspect relevant:

- System and agent prompts.
- Skills, tools, and orchestration.
- State and persistence.
- Memory scope, retrieval, correction, and deletion.
- Permissions, consent, guardrails, and action boundaries.
- Verification, logs, evidence, and rollback.
- Sub-agent responsibilities.
- Cross-surface continuity.
- Error, stale-context, interruption, and handoff handling.

The complete "Ingredients of an AI Teammate" source may expand these checks. Do not invent missing ingredient requirements.

## 3. Compare promise to support

For each promised behavior, mark:

- Demonstrated in a running path.
- Supported by implementation.
- Claimed but not supported by visible implementation.
- Not assessable from available evidence.

Do not treat inaccessible services as absent.

## 4. Identify contradictions

Prioritize mismatches such as:

- UI says an action occurred but code only simulates it.
- Copy implies memory but state is session-only.
- Product claims autonomy but every action waits for approval.
- Product claims consent but permissions are blanket.
- Product claims team context but memory is personal and unscoped.
- Prompt permits behavior the interface cannot explain or reverse.

## 5. Persist the artifact

Write:

`.humorphizer/audit/<timestamp>__<target-slug>.md`

Include:

1. Scope and evidence limits.
2. Promised-versus-supported table.
3. Ingredient coverage.
4. Edge-state coverage.
5. Contradictions and risks ordered P0, P1, P2.
6. Recommended remediation commands.

## 6. Respond

Lead with the most consequential promise-support gaps. Link the full artifact. Do not edit the project.
