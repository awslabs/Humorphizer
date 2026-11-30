# Craft

Shape, build, and verify a teammate experience end to end.

## 1. Run shape

- Complete `init` first when `TEAMMATE.md` is missing.
- Follow `shape.md`.
- Do not implement until the user confirms the behavior brief.

## 2. Inspect the implementation surface

Read:

- Representative UI and styling.
- State management and data flow.
- Prompts, agent definitions, tools, and service boundaries.
- Existing tests.
- Loading, success, error, and recovery components.

Use the project's established components and conventions. Humorphizer owns teammate behavior; use an available frontend-design skill when substantial visual design work is also required.

## 3. Implement the full behavior path

Build enough to demonstrate:

- Entry and useful first move.
- Work in progress and status.
- Human steering or revision.
- Completion and evidence.
- Relevant failure and recovery.
- Memory or continuity where the brief requires it.

Do not fake backend behavior without labeling it. A staged prototype may simulate data, but the interface and final report must distinguish simulation from a real action.

## 4. Test

- Run existing tests and checks.
- Add focused tests for changed behavior where practical.
- Exercise the flow in the runtime when available.
- Check the proof moments from the brief.
- Verify consequential actions have consent, evidence, and recovery.

## 5. Critique the result

Run a focused internal pass using `evaluation-rubric.md`. Fix P0 and P1 issues introduced by the implementation before stopping.

## 6. Report

State:

- What teammate behavior was built.
- What files changed.
- What was verified.
- Which behavior remains Supported, Claimed, or Missing.
