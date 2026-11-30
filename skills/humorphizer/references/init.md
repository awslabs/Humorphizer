# Init

Capture the product's teammate intent in `TEAMMATE.md`. This command gathers strategy; it does not implement the experience.

## 1. Load current state

- Read existing `TEAMMATE.md` if present.
- Never overwrite it silently. Ask whether to refresh the whole file or a named section.
- Read `PRODUCT.md`, specifications, prompts, agent configuration, and representative code when available.
- Read `teammate-template.md`.

## 2. Form hypotheses from the project

Identify what the code or docs already suggest:

- Business outcome and durable problem.
- Teammate role and starting expertise.
- Current human and AI responsibilities.
- Team context, permissions, and surfaces.
- Existing proactive, adaptive, and trustworthy behavior.
- Tool-era anti-patterns already visible.

Treat all inferred answers as hypotheses until the user confirms them.

## 3. Interview only for gaps

Ask two or three focused questions per round and wait. Complete at least one user-answer round unless every field is explicit in existing project context.

Cover:

1. What business outcome should improve?
2. What durable problem is newly solvable?
3. What is the teammate responsible for?
4. What uniquely human value remains?
5. What expertise must the teammate bring on day one?
6. Whose team context, goals, and boundaries govern it?
7. What may it initiate, remember, decide, or change?
8. How should it earn broader trust?
9. What would a bad, tool-like, or micromanaging version become?

Do not ask users to provide technical architecture they do not know. Translate product intent into implementation questions later.

## 4. Confirm the model

Summarize:

- Outcome and durable problem.
- Teammate role.
- Division of labor.
- Proactive, adaptive, and trust boundaries.
- Anti-goals.

Ask the user to confirm or correct the summary. Do not write `TEAMMATE.md` before confirmation.

## 5. Write TEAMMATE.md

Use `teammate-template.md`. Include only confirmed or code-supported information. Mark unresolved implementation evidence under `Evidence Status` instead of filling gaps.

## 6. Close

Report what was captured and recommend two or three next commands:

- New idea -> `/humorphizer shape <experience>`
- Existing prototype -> `/humorphizer critique <target>`
- Clearly tool-oriented target -> `/humorphizer humorphize <target>`

Do not create a visual design system or implementation plan during init.
