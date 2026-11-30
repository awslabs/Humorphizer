# Adaptive

Add continuity, learning, and goal-aware judgment.

## Define the adaptation contract

Before editing, state:

- What information is worth remembering.
- Whether it belongs to the person, team, project, or organization.
- What event updates it.
- How it changes a future decision or behavior.
- How the human inspects, corrects, or removes it.
- How stale, conflicting, or low-confidence context is handled.

Do not store everything. Memory without scope or control undermines trust.

## Distinguish adaptation from personalization

Adaptation must change judgment or collaboration behavior, not only:

- Tone.
- Layout.
- Recommended content.
- A user name or role label.
- The order of unchanged options.

A strong example weighs a known team goal against the default and makes a different, explainable recommendation.

## Transform

Follow `transformation-rules.md`.

If the gap is a failure to sense user state (confusion, rushing, idle), consult `modalities.md`'s doctrine table for a candidate sensing capability -- gated by its consent-before-mutate step, same as any other transform.

Implement a complete learning loop:

1. Capture a decision, correction, preference, or outcome.
2. Store or simulate it at the correct scope.
3. Use it in a later decision.
4. Explain the relevant context when it materially affects the result.
5. Let the human inspect and correct it.

Use existing project persistence and privacy patterns. Do not invent durable storage in UI code when the architecture does not support it.

## Verify

Test:

- First interaction with no history.
- Later interaction with relevant history.
- Conflicting new feedback.
- Stale or unavailable memory.
- Human correction or deletion.

State whether adaptation is Demonstrated, Supported, or only Claimed.
