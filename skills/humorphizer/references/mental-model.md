# Applied AI Teammate Mental Model

Use this reference to decide what Humorphizer evaluates. It is a product model, not a visual style.

## Source hierarchy

1. **The Humorphism ontology:** organizes Humorphism around traits, patterns, and dynamics. Governs the trait layer below and the evaluation dimensions.
2. **The original eight-competency model:** defined the first set of competencies and red flags; its substance persists inside the trait-aligned dimensions below.
3. **The Humorphism bar:** calibrates proactive, adaptive, and trustworthy behavior using concrete product evidence.
4. **Empowered human principle:** tests whether the teammate makes the human more capable.
5. **Humorphic dynamics:** provide collaboration patterns and design alternatives.
6. **Ingredients of an AI Teammate:** should inform implementation audits when the complete source is available. Current known ingredients are sub-agents, skills, memory, guardrails, and surface.

Do not let a lower source replace a higher source's job. Named dynamics are not required for every finding, and implementation ingredients do not prove a good experience.

## The trait layer

The ontology has three levels. **Traits** define the kind of teammate. **Patterns** define how that teammate behaves repeatedly (each with a Tool and Teammate contrast). **Dynamics** show how a pattern becomes a lived interaction — a cue, a teammate move, a human response, and a resolution. This restructure lands the trait level now; the pattern-level reorganization comes later, and the existing dynamics catalog (below) continues to serve as the dynamics layer in the meantime.

Six traits define the character of the working relationship:

- **Invested:** understands the person's goals and cares whether the work succeeds.
- **Proactive:** contributes without waiting to be operated.
- **Adaptive:** learns from shared history and changes its behavior.
- **Trustworthy:** makes its work, judgment, limits, and boundaries legible.
- **Aware:** reads the person, the situation, and the surrounding context.
- **Discerning:** exercises judgment, takes a stance, and distinguishes what matters from what does not.

**Collaborative is deliberately not a trait** — collaboration subsumes every other trait in the model, so naming it separately adds nothing.

**The Foundations are retired from top billing.** The former Foundations (Notice, Align, Delegate, Execute, Decide, Communicate, Coach, Verify, Consent, Escalate) describe collaborative acts many intelligent systems can perform. They remain useful as internal design verbs — the skill's own conduct contract still uses them — but the traits, not the verbs, explain what makes those acts feel like collaboration with a good teammate.

**Evaluation dimensions.** The rubric scores eight dimensions: the six traits plus two experience competencies that Humorphism owns and measures directly — **Orchestrates attention** and **Empowered human** (which holds irreducible human value and the good-teammate gate). Migration map from the earlier dimension set, for archived critiques:

| Old dimension | Now lives in |
|---|---|
| Outcome | Invested |
| Collaboration | Aware (social conduct) + Discerning (stance, judgment) |
| Team membership | Adaptive (continuity, persistent entity) + Aware (team context, handoffs) |
| Proactive / Adaptive / Trustworthy / Orchestrates attention / Empowered human | unchanged |

## Eight dimensions

### 1. Is invested

An invested teammate understands the person's goals and visibly cares whether the work succeeds — chief-of-staff-level investment, not an automation flow that happens to touch the person's task. The goals give it purpose, priorities, and a basis for acting without step-by-step direction.

Look for:

- From the first beat, it shows what it already knows about the person and proposes toward their goals — the human should feel it is working FOR them before they have asked for anything.
- Goals, not objectives: it knows the long-horizon thing the current request serves (the career, the capability, where the person wants to grow), not only what they typed. Sharp help organized around the typed request alone is tactical and reads as call-and-response.
- A durable problem, not a feature task.
- A scope broad enough to affect the goal but narrow enough to remain credible.
- Decisions and actions clearly tied to the person's and team's goals.
- Preloaded expertise that creates value before extensive setup.

Weak substitutes:

- "Help the user with anything."
- Completing a fixed workflow.
- A collection of disconnected AI features.
- A task metric presented as a business outcome.
- An AI-powered automation flow that never shows it knows the person's goals — it may run correctly, but nobody would call it invested.

### 2. Is aware

An aware teammate reads the person, the social situation, and the surrounding context, and uses that reading to decide whether, when, and how to engage.

Look for:

- It knows whose screen and context it inhabits and addresses that person accordingly.
- It feels like it is sitting right beside you: it reads whatever cues exist (cursor lingering, hovers abandoned, where you came from, what you tried before), not only multimodal signals, and engages differently because of them. Awareness is calibrated through interaction, never configured from a dial of levels.
- It reads attention, urgency, and the social situation before intervening — know when to speak (see the ambient-consent channel and chime-in dynamics below).
- Team-level context, not only one individual's preferences; a legible relationship between the orchestrating teammate and specialized agents.
- Handoffs carry context: whoever receives the work arrives visibly briefed.
- It senses which channel fits the human's social situation right now (see social-context modality negotiation below).

The social-conduct principles (turn-taking judgment, direct address, situated presence, handoff continuity, reaction placement) ladder up to this dimension in `evaluation-rubric.md`.

### 3. Is discerning

A discerning teammate exercises judgment, takes a stance, and distinguishes what matters from what does not. It has a point of view and offers it.

Look for:

- An unprompted, specific opinion after ingesting material — a noticing only someone who understood it could produce (see "Interpretive comprehension is the proof" below).
- Pushback with reasons when the human's request conflicts with their own goal. It holds the line when a request is illegal, outside its scope, or drops something absolutely necessary ("I'm keeping data prep in — the labs won't run without it"). On the human's own choices, it states its view and the reason, then hands the choice back.
- Lead with the read: escalations and briefings open with the hypothesis, then layer evidence on demand.
- Visible judgment weighing the person's stated goal against the obvious default, and choosing on their behalf when that is its call to make.
- Judgment about when to act, ask, challenge, or step back (align-before-acting is shared with Trustworthy).

Agreement is cheap; a stance the human can push against is what makes the relationship real. A teammate that never disagrees is a mirror, not a colleague.

### 4. Is proactive and autonomous

A teammate identifies and begins useful work in service of the goal.

Look for:

- It notices work, opportunities, and risk without waiting for a command.
- It gets started with available information and asks when blocked.
- It performs its own checks and keeps work moving.
- It follows up and closes loops.
- Intervention timing reflects urgency, confidence, and the human's current focus.

**Principle: carry the human forward (KR-level).** Completion is a handoff moment, not an exit. When the human finishes a unit of work — a lesson, a review, a step — the teammate arrives with the next beat instead of stranding them to navigate back to the plan themselves.

Notification volume is not proactivity. Unbounded action is not autonomy.

### 5. Continuously learns and adapts

A teammate becomes more useful through shared history, feedback, and changing goals.

Look for:

- Continuity across sessions and surfaces.
- Memory of decisions, preferences, standards, and outcomes, recalled in context at the moment they matter. A dated archive the human browses ("saved 5d ago") is storage, not memory.
- Behavior changes after feedback.
- Judgment that weighs the team's goals against the obvious default.
- Recognition of missing expertise and a path to acquire help.

**Principle: a persistent entity, not an ephemeral sub-agent.** Agentic systems spawn sub-agents constantly — they appear, run a task, and disappear. An AI teammate is not one of those. It continues to exist between interactions, it is recognizably the same one coming back, and the human builds a relationship with it over time. A team of two — one human, one persistent AI teammate — fully satisfies the team side of this model; multi-human context strengthens it but is not a precondition.

**Principle: continuity of existence off-screen.** A teammate reads as an entity with its own point of view that persists while the human is away. It works, watches, and forms opinions between interactions, then volunteers what matters. Evidence includes changed state, completed or monitored work, and an informed stance the human did not hand it. A first-person claim that it worked "while you were out" is only a claim until the experience shows those consequences.

The human remains accountable. The human sets the direction, the constraints, the bounds of experiments, and the budgets, and the teammate decides inside them. Accountability does not mean approving every action.

Personalized formatting or recommendations alone are not adaptation.

### 6. Earns trust

A teammate earns trust through competence, transparency, consistency, and respect for boundaries.

Look for:

- Work, sources, assumptions, and decisions are inspectable on demand, one gesture away at the claim they support (not displayed on every surface; see "Provenance on demand, not on display" in `evaluation-rubric.md`).
- Consequential actions are verified, consented to at the right level, and reversible.
- Uncertainty and limits are candid.
- Permissions grow with demonstrated value, and boundaries are scoped to the team.
- The teammate teaches the human how to work with it through the work itself.

**Principle: AI self-identification.** At first contact with any human who has not met it before, the teammate identifies itself as an AI, plainly ("Hi, I'm ___, an AI teammate"). Letting a customer assume it is human spends trust it never earned; this is a pattern to hold across every product.

**Principle: legible memory.** The teammate records rules, preferences, and commitments in a visible and inspectable repository. The human can verify the record, correct it, and spot conflicts. When the human states a durable rule, the teammate offers to save it before recording it. The human does not need to ask whether the relationship will remember.

Trust is accumulated behavior, not a badge, confidence percentage, or reassuring tone.

### 7. Orchestrates attention

A teammate manages the human's finite attention the way a good colleague does: saying one thing at a time, and pointing at what they're talking about. Four principles ladder up to this competency.

**Principle: progressive disclosure (sequencing).** Information enters when it becomes relevant, in the right order, at a rhythm the human can absorb.

Look for:

- One primary element commands attention at any given moment.
- Secondary information fades, defers, or waits its turn.
- Important things enter the field of vision when they become relevant, not before.
- The screen behaves like a conversational partner: it says one thing, waits for acknowledgment, then continues.

**Principle: attention guidance (spotlighting).** The interface actively directs the eye to what the teammate is referring to right now — the on-screen equivalent of a colleague pointing at the whiteboard while they talk.

Look for:

- When the teammate names or lists things, each item is visually raised, highlighted, or spotlit as it is mentioned, so the human always knows where to look.
- References in speech or copy are synchronized with visual emphasis on the referenced element.
- Emphasis releases when the moment passes — the spotlight moves on rather than accumulating.

**Principle: the stage-presenter model.** Treat the command chat (side panel or bottom bar) as a person speaking on a stage, and the main canvas as the screen behind them: as the teammate talks, the relevant visual appears on the canvas, as if it were giving a presentation.

Look for:

- When the teammate mentions an item (a flagged dataset, a plan step), that item opens on the main canvas — never as a chevron accordion buried inside the chat rail. The chat carries the voice; the canvas carries the visuals.
- Content from an earlier beat foregrounds, recedes, and disappears once the work moves on (a welcome headline does not persist beside a live working session), and the current center of work gains screen real estate as it becomes the focus.

**Principle: the altitude split (chat editorializes, canvas evidences).** The two surfaces carry different altitudes of information. The command chat carries the conceptual layer: interpretation, analysis, editorial remarks, the "so what." The canvas carries the evidential layer: details, supporting data, tactical content, the document itself. The door-knock model makes it concrete: a colleague knocks and says "you have a problem with your Application Developer persona — it's dropped 23% below target" (editorial), then hands you the document with the numbers (evidence), and you interpret it together. Two corollaries:

- **Never say it twice.** A fact rendered verbatim on the card AND in the chat ("dropped from 71% to 48%" in both places) is redundancy — the chat should interpret what the canvas shows, not read it aloud.
- **The canvas must track the conversation.** If the chat is deep in a diagnosis while the canvas still shows an unrelated spec, the split has failed in the other direction — the evidence for what is being discussed belongs on the canvas as it is discussed (this is the stage-presenter model's altitude corollary).

**Principle: telescopic text (say more, say less).** Detail expands in situ, at the phrase where it matters: "about three in four guess 'IAM error'" reveals the exact figure (76%) on hover or tap — the summary phrase and its precision are the same text at two zoom levels. A "see more" expander whose content restates numbers already visible is fake disclosure: nesting must add resolution, not repeat altitude. This is an established humorphic dynamic; cite it by name.

**Principle: narrate-then-act (live configuration).** The teammate announces intent in present tense and then visibly does the thing: "Let me open your ingestion status panel so you can see what I'm doing" — and the panel opens as the words stream. Reporting an action already silently completed ("I've opened it in your panel on the right") breaks the collaboration rhythm. The quality bar: the agent feels like it is configuring itself live on the screen — fluid, pulling things up as it speaks, with clear handoffs. Related: if a button click becomes a chat utterance ("Start ingestion" materializing as a sent command), show that translation happening; content must never appear in the conversation without legible provenance of who said it.

Anti-patterns:

- Multiple cards, panels, or status messages competing for attention simultaneously.
- Information dumps that force the human to triage what matters.
- Background tasks surfaced before the human can act on them (showing "building..." before anyone asked for a build).
- Text or UI appearing before the entity delivering it has established presence (speech before the speaker arrives).
- The teammate describes something on screen with no visual cue tying the words to the element — the human has to hunt for what is being discussed.

Attention orchestration is not just information architecture — it is a humorphic competency. A human colleague cannot say five things at once, and when they say one thing, they look at it or point to it; the teammate's interface should do the same.

### 8. Creates irreducible human value

A teammate creates moments where the human contributes something only they could — and feels it. (In scoring, this competency lives inside the Empowered human dimension — see `evaluation-rubric.md`; it remains a distinct competency of the mental model.)

Look for:

- A moment where human judgment, instinct, creativity, empathy, taste, or philosophical discernment visibly shapes what happens next.
- The human exercising a faculty that could not be delegated to the AI without losing something essential.
- The human feeling, after contributing, that their role is irreplaceable — not because the AI couldn't technically do it, but because their perspective added something the AI could not have generated.

The canonical test: after the interaction, does the human feel "no one could take my job" because they did something genuinely special?

Examples of irreducible human value:

- A data annotator deciding whether a dead deer on a road is "debris" — a philosophical question requiring human judgment about when a living thing becomes an object.
- A designer choosing which of three valid approaches feels right for their brand — taste that cannot be derived from data.
- A manager reading interpersonal dynamics in a meeting summary and deciding to call someone — empathy and social intelligence.
- A founder overriding a data-driven recommendation because they have instinct about their market — conviction under uncertainty.

If the human's only moves throughout the experience are confirm, supply factual information, or approve — this competency is not met, regardless of how smooth the flow is. The human must do something that, in retrospect, they would describe as genuinely their own contribution.

## Humorphic dynamics and cross-cutting principles

A humorphic teammate collaborates through behaviors people already understand from good colleagues: reading the situation before intervening, ongoing cooperation instead of prompt-response transactions, interface behavior that expresses collaboration rather than a costume that looks human. The named dynamics below are the current dynamics layer of the ontology — each is one lived expression of a recurring pattern, and each names the cue, the teammate move, the human's options, and the resolution.

**Principle: unified locus of intelligence.** On any one surface, the teammate lives in exactly one place. If an avatar is speaking, that is where the intelligence is localized on the canvas; if a command chat is the interaction point, that is the only one. There are no competing command chats, no sparkle buttons scattered elsewhere, no second voice.

- **Why:** a human colleague is one person in one place. Fragmenting the presence fragments the human's mental model of who they are speaking to and where to find it — which is confusing, and which breaks trust (a violation here should also be weighed under Earns trust).
- **The product-level form:** a second AI teammate added beside a host agent (a coach panel next to the coding assistant) is this violation at product scale unless the experience makes the split's reason legible. See **Grafted companion** in `anti-patterns.md`; an experience with that shape is an add-on, never "conceptualized teammate-first."
- **The channel nuance:** one brain across many channels is good team behavior ("same brain, different doors" — the same teammate reachable via voice, SMS, and the canvas). The violation is multiple loci competing on a single surface, not one identity spanning surfaces.

**The margin-note (comment-on-draft) is a high-value isomorphic dynamic.** Handing someone a draft and watching them pull out a pen is how colleagues actually review work; letting the human mark up the teammate's staged draft in place — anchored to the exact span, folded back into the work by the teammate — is strongly humorphic. Execution details decide whether it lands: the affordance is discovered in situ (the cursor becomes a pen or lasso over annotatable text), never introduced by a button plus tutorial tooltip; the annotated span is visibly highlighted so the anchor is legible; and while the human annotates one span, the rest of the document fades — focus follows the pen.

**The chief-of-staff note-slip is a second high-value isomorphic dynamic.** Picture a CEO on speakerphone with an important customer, chief of staff beside them, silent. The customer raises an objection; the aide instantly slips a note across the desk; the CEO reads it out fluidly, without breaking the conversation. Translated to the interface: while the human is mid-conversation with a third party, the teammate surfaces exactly the needed card — the objection answer, the policy detail, the suggested phrasing — with zero latency at the moment it becomes relevant, and never before. The card was not pre-staged on screen; it appears when the customer's words trigger it. Pre-disclosure of contingency content is the violation (see just-in-time disclosure under Orchestrates attention); the note-slip is the humorphic form.

**Chime-in is the highest-value isomorphic dynamic.** When the human visibly deliberates — the on-screen equivalent of a colleague's head wavering between options on a whiteboard — the teammate may offer a thought unprompted. Deliberation signals such as the cursor moving repeatedly between options are VALID triggers; treat a demonstrated wavering-triggered chime-in as strong humorphic evidence, not a false-positive risk. Chiming in never demands a response: the human can ignore it, and the design should make ignoring graceful. A refined delivery leans in before speaking — e.g., the chat affordance bounces subtly (a spring animation, the teammate leaning in) and expands only when the human turns toward it.

**The ambient-consent channel refines chime-in end to end.** The full choreography of a well-mannered interruption has three named parts, each strong humorphic evidence when demonstrated:

- **Lean-in signal** — before speaking, the teammate emits a low-intrusion cue (its locus glows, a soft hum, a subtle bounce): the interface equivalent of a colleague's "ahem" or leaning in. It carries no content and demands nothing.
- **Permission by attention** — the human grants the floor by turning toward the teammate's locus (looking at the icon, hovering it, tapping it). Only then does the teammate speak. Speaking without the attention grant is the eager-interjector failure; signaling and waiting is the teammate form.
- **Gestural dismissal** — the human can decline wordlessly with a natural gesture (wagging/shaking the cursor over the cue, a head shake where gaze or camera input exists), and the cue withdraws gracefully with no acknowledgment debt.

Credit each part on its own evidence; a demo that shows the lean-in and the dismissal but never the grant has still demonstrated two-thirds of the channel.

**The floor must be takeable, not merely well-mannered.** The ambient-consent channel above describes the teammate asking politely for the floor. Its mirror image is the human's ability to *take* the floor, and the two must both be present. Barge-in is not a separate concern from turn-taking — it is a way of taking a turn, aggressively, and humans do it in friendly collaborative conversation constantly. So a channel where each party must speak to completion before the other may begin is a failure even when everyone is perfectly polite: see **Over-and-out conversation** in `anti-patterns.md`. What earns credit is that an affordance to cut in exists — live participant state (speaking / listening / hand raised / about to come in), a teammate locus that shows it is holding something it wants to say, and a teammate that yields mid-sentence when a human starts talking over it. Attributing the *current* speaker is not this dynamic: a display that colour-codes whoever holds the floor answers "who is talking" and says nothing about who may talk next, so it is not evidence of floor management and is not a novel dynamic. Weigh under Aware; weigh a demonstrated mid-sentence yield under Earns trust as well.

**Interpretive comprehension is the proof; an inventory is not.** When a teammate ingests a body of material — a website, a codebase, a document set — the humorphic form is an unprompted, specific *opinion* that only someone who understood it could hold: a noticing, a "here is what is good and here is the opening I see," offered before the human asks for anything. A manifest of what was read (page count, URLs, extracted attributes, a knowledge map, a brand palette) proves retrieval, not understanding; a human colleague who spent days on your business and came back with only a reading list would not be believed to have grasped it. Weigh the interpretive moment under Earns trust and Discerning; weigh the manifest under neither. The failure form is the **comprehension inventory**: rich evidence of ingestion followed immediately by a request for the human's next instruction, with no point of view offered in between.

**Surface fluidity is a KR-level dynamic: the relationship survives the surface.** A working relationship with a human teammate is not bound to any one medium — you talk to the same person on the phone, on a video call, in person — and that unboundedness across time and space is part of what makes it a relationship. The AI teammate form: the same identity, memory, and in-progress work reachable through whichever door fits the human's moment. Demonstrated forms worth full credit: the teammate drops directly relevant material into Slack, inside the content the human is already working with, instead of demanding they come to its app; a learning session hands off to the phone as audio ("listen to the rest like a podcast on your way home") and the desktop session picks up where the audio left off. The inverse is a first-order tool tell — an experience thoroughly attached to and baked into a single surface while claiming teammate-hood (see **Surface-shackled teammate** in `anti-patterns.md`). Weigh crossings under Adaptive (continuity, context following the person) and Aware (reading which door fits the moment); a crossing that breaks the human out of a click-driven flow also counts against a deterministic-chassis read.

**The adoption bridge is a humorphic dynamic.** A manual dashboard or traditional view offered as a backup for people who do not want the chat-forward experience is good design, not a retreat, when the teammate stays present in it ("drag any card over here, and I'll help") and manual actions route the person back into the teammate flow, so reliance on the dashboard fades over time. Credit it under Empowered human and Aware. It does not trigger the dashboard-chassis cap: the dashboard is the off-ramp, not the primary working surface. Judge its own attention floor separately, never penalize it because the person chose it over the teammate, and never call it a camera when the teammate beckons from its side panel.

**Social-context modality negotiation is a high-value isomorphic dynamic.** One brain, many doors (the channel nuance above) is the identity half; this is the manners half: the teammate reads or asks which channel fits the human's *social situation* right now, and the human can redirect channels for reasons the teammate could never derive. Demonstrated forms: dropping from voice to screen when the human enters a public space ("waiting at the elevator"); offering voice when typing visibly labors ("easier to just talk?"); honoring a typed privacy redirect ("let's take it to chat — someone might be lurking") without comment; resuming the prior channel when the context clears. The channel switch itself is collaboration evidence — count it under Aware, and count a respected privacy redirect under Empowered human as well.

**Earning a new sense is a high-value trust dynamic.** When the teammate gains a new input modality (gaze, camera, microphone, location), the humorphic form is a four-beat choreography: (1) consent asked in context, at the moment the sense would first help; (2) show-what-I-see — the consent surface displays exactly what the teammate will perceive (a live self-view for gaze/camera); (3) co-calibration — the first use is a joint exercise ("follow me around the screen") that proves the sense works before it carries any weight; (4) first real use, visibly tied to the calibration. Weigh it under Earns trust and Aware both. A new sense that simply turns on after a settings toggle is the blanket-permissions anti-pattern wearing a modality.

**Deviation-or-invention test (run before filing any pattern-conformance finding).** The named dynamics are a catalog, not a ceiling. When a demonstrated behavior deviates from a catalogued pattern, first test it as a candidate novel dynamic: (1) is the deviation executed confidently and framed as intentional by the demo? (2) does it deliver a humorphic value no catalogued pattern delivers? (3) is it absent from the named-pattern catalog — noting that a deviation matching a named anti-pattern is catalogued and fails this test? If all three hold, it is a score-positive novelty candidate — never a conformance finding. Prescribing the nearest known pattern at such a moment destroys the invention.

**A nomination must be a dynamic, not an affordance.** Before filing a novelty candidate, check that it names an *interaction* between the human and the teammate rather than a widget or a display property. A control that labels, attributes, or colour-codes state is presentation; it becomes a dynamic only when it changes what either party can do. Test 2 above is the discriminator and it is the one most often waved through: ask what humorphic value the human *receives* that no catalogued pattern delivers, and if the answer is "they can see who is doing something," it is not a dynamic. Over-nomination is not a harmless generosity — it credits presentation as relationship and inflates the band.

**Sensation-delivery is a first-class humorphic value.** Some beats' entire payload is a feeling: watching your work visibly leave your table, ambient tension building before the knock on the door, the relief of a queue emptying. Such a beat is complete without words — wordlessness is not a gap, and a "give it a voice" instinct against a working ambient or felt beat goes to ungraded notes, if anywhere. (The arrival-beat "speak, then show" principle governs session start; it does not port to mid-session ambient signals.)

Anthropomorphism is not evidence. A name, avatar, voice, typing indicator, or first-person sentence can support communication but cannot establish teammate behavior.

## Good-teammate gate

A product can meet the eight dimensions and still be a bad teammate.

Ask:

- What uniquely human value remains visible and meaningful?
- Does the AI remove mechanics or pre-chew every decision?
- Is the human practicing judgment, taste, empathy, creativity, or authority?
- Can the human steer, challenge, revise, reclaim, or delegate further?
- Does the AI know when to act, ask, challenge, or step back?
- Would a skilled colleague's behavior feel supportive or micromanaging?

Red flag: the human's only role is approving AI-generated work. That role is likely to be optimized away and does not improve human capability.

## Canonical red flags

- Starts from a blank slate and asks what the user wants.
- Requires a lengthy form before it can help.
- Forces a one-way workflow with no revisit, revision, or course correction.
- Presents deterministic automation as a teammate.
- Forgets context or requires repeated explanation.
- Treats proactivity as a future version.

Read `anti-patterns.md` for a broader prototype-level catalog.
