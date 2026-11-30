# Modalities

Static doctrine for when Humorphizer suggests that a prototype sense or answer through a channel beyond typing and clicking, and how to word that suggestion. It is read-only reference. It is not a live check of what a project has installed, and it never names a product or library.

## Why this file is static

A modality suggestion is judgment, not discovery. Humorphizer decides which kind of weakness, in which dimension, a sensing or output channel could plausibly close, then says so at the level of a category ("a gaze or dwell signal could close this gap"). The skill owns that reasoning and versions it with its own releases. It does not inspect the project's dependencies to decide what to recommend, and it does not penalize a prototype for lacking a particular tool.

## Channels

These are categories of signal and output, not products. Use them as the vocabulary for a suggestion.

- **Voice in and voice out.** Speech to text and spoken replies.
- **Hand gestures.** Pointing, raising a hand, grasping and dropping, crumpling, holding up a finger.
- **Head gestures.** A nod to confirm, a shake to dismiss.
- **Gaze and dwell.** What the person is looking at, and where their attention has settled.
- **Posture and lean.** Moving toward or away from the screen.
- **Facial expression.** A cue the teammate names ("you squinted"), never a verdict about feelings.
- **Typing cadence.** Pauses, deletions and a stalled field. Never the typed content itself.
- **Presence.** Whether someone besides the primary person has entered the room or the frame.
- **Pointer behavior.** Where the pointer rests, hovers or wags.
- **Ambient context.** Time, place, device.

A prototype adopts a channel on demand, only when it is needed to sense a moment, and stands it down afterward. An always-on camera or microphone is a red flag in a review, not the expected shape. A channel that simply turns on after a settings toggle, with no moment where it was earned, is the blanket-permissions anti-pattern wearing a modality (see `mental-model.md`, "Earning a new sense").

## A channel earns credit only when it beats a click

A gesture or voice path earns humorphism credit only when it saves the person effort in that moment, fits a moment when their hands or eyes are busy, or carries meaning a click cannot. When it does the same job as a button with equal or more effort, file it as a General Craft note (see "Humorphism vs general craft" in `evaluation-rubric.md`). It never counts as evidence under any dimension. Apply the same test before suggesting a channel. A held thumbs-up that does a continue button's job is the standard example: people in studies judged the gesture redundant because lifting a hand is the same effort as a click, or more.

## Voice legibility in hands-free mode

When a teammate listens for a wake word, both the moment its name is heard and the live capture that follows need a visible cue at the teammate's locus: an orb, a waveform, a glow on the composer the instant the name registers. A placeholder line of text ("Listening for your message...") does not count as listening feedback and earns no Aware credit. The same applies to the wait that follows: a bare spinner gives the person nothing to look at, so a visible account of what the teammate is doing is part of the channel.

## Doctrine: dimension to channel

This table maps the kind of weakness in a dimension to the channels that are a plausible remedy. Do not use it as a menu. A suggestion must be earned by a finding already on the page (see the proportionality guardrail below).

| Dimension | Weakness pattern that earns a suggestion | Candidate channel |
|---|---|---|
| Adaptive | The teammate cannot tell whether the person is confused, rushing or idle, and treats every session identically | Gaze or dwell, facial-expression or posture cues, typing cadence |
| Trustworthy | A consequential action is confirmed only through a click, with no sign the person attended to what they approved | Dwell on the confirmation target, spoken confirmation, a deliberate confirm gesture |
| Orchestrates attention | The teammate has no way to know what the person is looking at or ignoring before it interrupts | Gaze or dwell, pointer rest |
| Proactive | The signal that should trigger initiative is only ever a button click, never an ambient cue the teammate could notice itself | Hand gesture, gaze, presence |
| Proactive | The teammate waits for an explicit "I'm stuck" instead of noticing struggle as it happens (hesitation, backspacing, a stalled field), the way a colleague watching someone type would | Typing cadence |
| Aware | Interaction is exclusively typed or clicked, with no lower-friction channel for a person already mid-task | Voice in and out |
| Aware | A voice channel exists but is half-duplex: each party speaks to completion, nothing shows who is listening or wants the floor, and the person cannot cut in | Raise-hand or dismissal gesture, permission by attention (dwell on the teammate's locus), an about-to-speak cue. True barge-in also needs continuous voice-activity detection, which is a larger build than the other three. |
| Aware | The person has to describe what they mean instead of pointing at it | Point-and-ask: pointing or looking, plus speech, plus a capture of what was pointed at |
| Aware | The teammate interrupts by simply appearing with words already on screen, with no earlier wordless cue and no moment where the person visibly turned toward it | Cue-then-consent sequence (see below) |
| Discerning | The only way to confirm or dismiss a stance the teammate has taken is a click, with no lighter non-verbal channel for someone already using their hands or voice | Head gesture: nod to confirm, shake to dismiss |
| Trustworthy | The teammate keeps showing something sensitive (a readout, a draft, a notification) with no regard for whether someone else has walked into the room | Presence detection that blurs or defers. A privacy signal, not an engagement one. |
| Empowered human | Not a primary target. A channel is a way to sense or answer, not a labor-rebalancing move. A modality-mediated moment (a respected privacy redirect, for example) can still count as incidental evidence per `mental-model.md`. | None by default |
| Invested | Not a primary target. A channel is a means, not a business outcome. | None by default |

Read these before citing any row:

- **Typing cadence** is a genuine "notices work or risk without waiting for a command" signal. It is a stronger fit for Proactive than an ambient cue like gaze or hand gesture. It senses how someone types, never what, so the suggestion never implies reading the content.
- **Presence** is a privacy signal. Do not route a presence finding to Aware or Adaptive. The only earned citation is a Trustworthy gap: a teammate that keeps a sensitive surface exposed with no regard for who else is in the room. Most prototypes have no sensitive on-screen content worth gating on a second face, so the absence of presence detection is almost never a finding.
- **Cue-then-consent** is the formal version of the interruption finding. It covers any interruption, not only voice: a tooltip, a suggestion panel, a notification. The sequence is a wordless cue, then the person grants attention (rests the pointer, taps or dwells), then words appear, with an easy dismissal. Do not cite it for "the UI interrupts too much" in general. That is a different finding about timing under Orchestrates attention unless the specific missing piece is the cue-then-consent sequence itself.
- **Head gesture** is the first doctrine row for Discerning. Use it narrowly: only when the finding is about the confirm or dismiss channel for a stance the teammate already took. A nod or shake suggestion with no specific confirmation moment to attach to is exactly the manufactured fit the guardrail below exists to catch.
- **Point-and-ask** is cross-cutting rather than single-dimension. When a finding shows the person describing what they mean instead of pointing at it, the remedy is one combined gesture (point or look, speak, and capture what was pointed at together), not three separate suggestions.
- **Lean-in and lean-back** have no row of their own. The signal is too weak and too easily over-read as "engaged" or "bored" to carry a suggestion alone. It may corroborate an Aware or Adaptive finding that already has a stronger primary signal behind it.

## Composite dynamics

A single channel is often the right remedy. Some findings are shaped like more than one gap at once, and the strongest remedy is a combination of two or more channels producing a dynamic neither makes alone. Look for this shape. This is reasoning the skill does, not a second inventory: a composite is two or more rows of the table above, read together against a finding that needs more than one of them.

- **Dwell plus cue-then-consent.** The teammate has something worth surfacing but no earned moment to surface it. Settled attention becomes the wordless cue, continued attention or a tap becomes the grant, and only then do words appear. It closes an Aware or Orchestrates-attention finding that a gaze suggestion alone would only half close: gaze says "here", consent says "and now it is right to speak".
- **Typing struggle plus cue-then-consent.** The same consent sequence triggered by a different signal. Offer help through a wordless cue instead of an interruption. A Proactive struggle-detection finding then also earns credit under Aware's eager-interjector guardrail.
- **Presence plus visible behavior.** Detection alone is not the finding. The teammate also blurs, redirects or defers when someone else enters the room, then says what it did when the person returns. The move goes from "no privacy awareness" to a demonstrable Trustworthy and Adaptive moment: it noticed, it acted, it can account for the act.
- **Head gesture plus voice.** Confirmation is the gap and the voice channel is absent or half-duplex: nod or shake for the quick low-stakes confirms, voice for anything richer than yes or no.
- **Point, speak, capture.** One press-and-hold gesture that sends what the person said together with a view of what they pointed at. It resolves "the human has to describe what they mean" in a way no single piece does alone.

The same proportionality rules apply to a composite as to a single suggestion. The finding comes first and stands alone, the suggestion is framed at the category level, and a combination is not owed just because one is constructible.

**Gesture suggestions come from the humorphic quadrant.** When a finding earns a hand, head or body gesture, propose a gesture people already make with a colleague or a physical object (point and ask, nod, lean, grasp and drop), never an invented command or a rebuilt mouse. See `references/gestures.md`.

## Proportionality guardrail

The risk is not volume. Channels are load-bearing for several dimensions, and a critique with several real gaps should surface several suggestions. The risk is a manufactured fit: citing a channel for a finding that does not need one, which makes the critique read as an advertisement instead of a judgment. The gate is earned-ness per finding, checked independently every time, not a ceiling on how many findings may earn one.

- **A silent or non-sensing prototype is not itself a finding.** The absence of a channel is only citable when a dimension weakness was already surfaced on its own evidence and a channel is the plausible remedy. Non-suggestion is the default.
- **The finding must stand on its own without the channel.** Before citing a remedy, check that the finding would still be a real P0, P1 or P2 if no sensing technology existed. If the finding only exists to make room for the suggestion, drop the suggestion, not the finding.
- **The finding must come first.** A suggestion is cited as a candidate remedy for a weakness the critique already identified on its own evidence. It is never an unprompted opportunity with no backing finding.
- **More than one channel is fine.** A finding that is genuinely multi-signal can carry more than one channel, or a composite. Each independent, well-earned finding gets its own suggestion, and a critique with five real gaps can earn five. The gate stays earned-ness, never a count.
- **Frame as a category, not a product pitch.** Say "a gaze or dwell signal could close this gap", "a point-and-ask capability could close this", or "pairing an attention signal with a confirmation gesture could close this". Never name a product, a library or an API.
- **Do not add a second demerit for a missing capability.** Note the sensing or output gap as a normal finding. Do not add "and no sensing capability is present", which would steer the person toward a specific vendor choice, the same overreach the skill avoids for aesthetics.
- **A declared-but-broken capability is a defect, not a recommendation.** If a prototype already claims a sensing channel and it does not work, report it like any other broken state.

## Privacy and consent guardrails

A suggestion that involves a camera, a microphone, or any analysis of a face or body carries its own consent pattern with it. The skill describes a behavior. It does not install anything and it does not itself capture or analyze faces, bodies or voices in order to write a critique.

- **Consent in context.** Ask at the moment the sense would first help, not in a settings page. Use the four-beat choreography in `mental-model.md` ("Earning a new sense"): consent asked in context, show what it perceives, co-calibrate, then first real use.
- **Off by default, on demand.** The channel is active only while it is needed, then stands down.
- **Local by default.** Prefer processing on the person's own device, and do not retain raw video, audio or face data unless the person chooses to.
- **Name the signal, never the feeling.** "You squinted, want that bigger?" names what was seen. "You seem frustrated" guesses at what can only be inferred. Never suggest inferring identity or emotion.
- **Check local requirements.** Add one line telling the builder to check their own organization's privacy and legal requirements before shipping any sensing channel.

## Recommend vs. implement

No dedicated command exists for this, and none should be added. A standalone command would duplicate the refine commands' consent and edit contract while bypassing it.

- **Recommend** lives inside `critique.md` output. A suggestion, single or composite, is evidence in a dimension finding like any other. It is fully read-only and gated by the proportionality guardrail.
- **Implement** folds into the existing refine commands (`adaptive`, `trustworthy`, `proactive`) as one possible strategy for closing a gap in the dimension that command already owns. It sits behind the same confirm-before-mutate step in `transformation-rules.md`. `adaptive` might wire in a gaze or dwell signal, `trustworthy` a spoken confirmation, `proactive` typing-cadence struggle detection. The command chooses the means: platform capabilities, or a library the project already uses. A composite recommended earlier is wired by the command itself, following the worked shapes above rather than inventing a new pattern.
- **`empower` is not an implement home.** A channel is not the labor-rebalancing move that command owns.
- **Discerning and Orchestrates attention are recommend-only.** No refine command owns either dimension today, so a suggestion under them has no implement follow-up. That does not change how the suggestion is written.
- **Wiring a specific sensor into a specific file** still needs the person's go-ahead at the point of that edit, like any other transformation.
