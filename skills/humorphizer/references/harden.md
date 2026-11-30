# Harden

Make teammate behavior hold up when context, confidence, tools, permissions, or actions fail.

## Build a failure matrix

For the target behavior, cover relevant cases:

| Failure | Detection | Teammate response | Human option | Recovery |
| --- | --- | --- | --- | --- |

Consider:

- Missing, stale, or conflicting context.
- Memory unavailable or incorrect.
- Weak or ambiguous signal.
- Tool or sub-agent failure.
- Partial completion.
- Permission denied or revoked.
- Verification failure.
- Human interruption or changed direction.
- Offline or delayed work.
- Cross-surface handoff.
- Consequential action cannot be reversed.

## Teammate response standard

A good failure response:

1. Stops before compounding harm.
2. Says what happened in human terms.
3. Preserves completed work and context.
4. Shows what it checked.
5. Offers two or three viable paths when judgment is needed.
6. Resumes cleanly after the human decides.
7. Learns from the correction when appropriate.

Do not dump raw technical errors unless the user is debugging and needs them.

## Transform

Follow `transformation-rules.md`.

Implement the relevant states across UI, state, prompt, and service boundaries. Avoid a generic toast as the only recovery mechanism for relationship-defining failure.

Make ownership clear:

- What the teammate will retry itself.
- What requires human judgment.
- What is escalated to another system or person.
- What remains safely staged.

## Verify

Trigger or simulate each high-risk matrix row. Confirm:

- No false completion.
- No lost work.
- No repeated prompt for known context.
- Clear re-entry after recovery.
- Accessible status communication.
- Activity history remains accurate.

Report any failure that could not be exercised as Supported or Claimed, not Demonstrated.
