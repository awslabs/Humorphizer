# Evaluation Rubric

Use this rubric for critiques, audits, transformations, and post-change verification.

## Evidence before verdict

For every claim, record:

- **Evidence:** file, component, state, screen, prompt, configuration, or observed interaction.
- **Level:** Demonstrated, Supported, Claimed, or Missing.
- **Inference:** what the evidence reasonably establishes.
- **Limit:** what cannot be concluded.

Do not award prototype credit for a future-tense specification. Do not assert absence when the relevant implementation is unavailable.

**Full-load credit rule:** credit a mechanic only for the humorphic load it fully carries, not for existing. Tick-and-strike that leaves delivered content on screen is partial orchestration — delivered items should recede. Well-written interruption copy without brevity and line-level hierarchy is partial — the door-knock is one sentence, and the lines that matter are visually differentiated. A join/participation affordance parked in chrome is partial — arrival should emerge from the conversation ("maybe I better join"), not a corner button. Name the partial credit in the dimension entry; the shortfall is finding material.

**Evidence direction (walkthrough critiques):** the walkthrough is the evidence; the codebase calibrates judgment about what WAS shown. Never use source code to argue that something didn't happen in the walkthrough or that a capability is missing from the experience. Scripted, choreographed behavior is the correct implementation for a vision prototype — evaluate the depicted experience, and never discount a dimension because the backend is staged. This exclusion is total: staging may not appear as a finding, a distance-to-next-band rationale, or a score cap — not even hedged with "I'm not penalizing the scripting." If a score rationale would evaporate were the prototype a shipped product, it is not a rationale. **Depicted instantaneity is inside this exclusion, not outside it.** A prototype in which researched answers land with no elapsed time, no thinking beat, and no disambiguation may read as unbelievable, and that is worth saying — but it is a storytelling and credibility observation belonging in Staging Notes, ungraded, never a humorphism finding and never a score input. The reason is that the critique scores *desirability*, not *feasibility*: zero latency is usually the desirable thing, so its presence cannot be a defect in the relationship being depicted. Do not silently drop the observation either — a believability note that would help the next cut belongs in Staging Notes.

**Scope (walkthrough critiques):** findings evaluate the humorphic experience that was demonstrated. Demo-execution issues (features that misfire during narration, wrong clicks, glitches) belong in an ungraded General Notes section, never in findings — a demo glitch is not a trust defect. No counterfactual findings about modes or flows the designer chose not to show.

**Real-world research is not vision evidence:** PMF studies, usability findings, adoption metrics, or any research measuring the shipped product may arrive alongside a vision demo (attached docs, PDFs). Read them for context and vocabulary only. They never calibrate the score, never lower a dimension, and never generate findings — "the film glides past what the study measured" is a category error, because the vision critique judges the North Star being portrayed while the study measures a different artifact. The team will adulterate and compromise on the way to shipping; the critique's job is the ideal, not the distance to it.

**Depicted-behavior evidence (any product channel):** the critique judges behavior the product depicts on any of its channels — nothing else carries a dimension.

- **The evidence window opens at the first depiction of product behavior — on any of the product's channels, not just its UI.** When pre-UI film shows the AI itself acting through a product channel (a voice call with a customer, SMS, an ambient device), that conduct is first-class evidence for Aware, Discerning, Trustworthy, and voice findings even though no UI is on screen. What stays excluded is framing in which the AI is not a participant: title cards, scenario setup, talking-head context. Name the timestamp where judgment begins. Demo scaffolding built INTO the prototype counts as framing too: a chapter picker, scenario-selection page, or "watch two things grow" preamble screen sets scope only — judgment begins where the depicted working relationship starts.
- **The depicted human's scripted conduct is part of the vision being sold.** In a produced demo, a line the design put in the human's mouth (an opening script, a coached phrase from a talking-points surface) may generate a finding when it models an anti-humorphic move — the finding targets the design that scripted the line, never the actor. Example of the standard: a specialist joining an escalated call should arrive briefed ("I took a look at your case, and there were some problems"), not open with a leading question.
- **Never credit an affordance from its label.** An expander, "See the numbers" link, drill-down, or badge earns evidence weight only after you have inspected what it reveals (open the frame where it is expanded, exercise it live, or read its content). If the expansion was never observed, the affordance caps at `Claimed` — and if the observed expansion merely repeats information already on screen, it is fake disclosure and a finding, not a strength. Scope for vision prototypes: when the gesture→response dynamic itself is demonstrated and deeper content demonstrably exists elsewhere in the product, a single canned reply's shallow content is sample-data hygiene — General Notes, ungraded. Fake disclosure earns a graded finding only when the pattern repeats across the session or the expansion mechanism itself is hollow, and it never enters the verdict paragraph on the strength of one scripted string.
- **Voiceover claims never carry a dimension, in either direction.** A narrator may call the AI proactive, adaptive, or say the human "adds her uniquely human touch" — if the screen doesn't show it, the claim caps at `Claimed` and must not appear as evidence in the dimension walkthrough, in either direction. Voiceovers will claim all sorts of humorphic things; buying them corrupts the weighting.
- **Narrated triggers with on-screen responses ARE evidence.** When narration names the trigger mechanism of a dynamic (ambient cursor wavering, a highlight, a deliberation signal) and the screen shows the response landing at the plausible moment, credit the dynamic as demonstrated for the depicted experience. Spoofed and scripted trigger detection is legitimate prototype craft — ambient-signal intelligence does not need to be piped to a backend with code to count. Never hedge such a beat with "the video cannot confirm the system actually read the signal"; within the fiction, the AI is real, and the depiction is what is being scored. (The voiceover rule above governs claims with NO on-screen response; this rule governs shown responses whose trigger the narration explains.)
- **Narration that editorializes is never a finding.** The zero-weight rule cuts both ways: a voiceover summarizing or grading what the film already demonstrated ("proactive, adaptive, and trustworthy — a teammate, not a tool") is normal filmmaking rhetoric, not a defect. Ignore it in the weighting; never write a finding that the film "narrates its own thesis" or "tells rather than shows." The only correct handling of an editorializing line is to exclude it from evidence.
- **First-person product copy is voiceover one level down.** Chat bubbles or status text in which the AI claims teammate behavior ("while you were out, I kept the pipeline moving", "2 I held for your eyes") are scripted assertions, not demonstrated behavior. Such claims cap at `Claimed` unless the interaction model embodies them on screen — the work, the timing, and the human's real options visibly change accordingly. A dashboard whose chat narrates teammate-ness is still a dashboard.
- **The designer's own docs are context, never finding material.** A README, spec, or roadmap — including its own "not yet built" list — must not generate findings. Critiquing an unbuilt roadmap item is a counterfactual with the designer's homework as the source. Data-model structure found in source code (e.g., a reserved-decision object with options and consequences) calibrates judgment about what WAS shown and caps at `Supported`; it never makes a behavior `Demonstrated`.

## Humorphism Score (0–10)

Assign a single integer from 0 to 10. This is the primary verdict.

| Score | Meaning |
|---|---|
| 0–2 | **Tool.** The human operates fixed controls or a deterministic workflow. AI may generate content but waits to be invoked, loses continuity, and owns no outcome. |
| 3–4 | **Agent-shaped tool.** Autonomous or generative capability exists, but the relationship is prompt → review → approve. Chat, avatars, or agent language may disguise a tool-era model. |
| 5–6 | **Emerging teammate.** Meaningful teammate behavior in multiple dimensions, but gaps in initiative, continuity, trust, disclosure, human value, or team context prevent a durable working relationship. |
| 7–8 | **Teammate.** The AI works toward a clear outcome as a credible team member, acts and adapts with judgment, earns trust through evidence, orchestrates the human's attention, and creates moments where the human contributes irreplaceable value. |
| 9 | **Exceptional teammate.** All dimensions credibly satisfied with unusually sharp execution — calibrated initiative, genuine human leverage, trust earned through visible proof. |
| 10 | **Novel teammate.** All known dynamics executed at ceiling, plus the experience introduces at least one humorphic dynamic absent from the named-pattern catalog — a new pattern of human-AI collaboration that expands what teammate means. |

A score of 10 should be vanishingly rare — but rare is a base rate, not a verdict procedure. Hunt for the novelty candidate first (see the deviation-or-invention test in `mental-model.md`), then decide; never spend the search justifying "not 10." One genuinely new dynamic carries the novelty clause when the known dynamics execute at ceiling.

**Band-10 clarifier: ceiling ≠ flawless.** "All known dynamics executed at ceiling" is a judgment about how the demonstrated dynamics are executed, not a zero-defect requirement. When a genuine novelty candidate passes the deviation-or-invention test AND no finding exceeds P2, an accumulation of P2-grade blemishes does not defeat the ceiling condition — P2s are strengthening notes on a relationship that already works, and they live in the findings, not the verdict. A denial of 10 in the presence of a passing novelty candidate must cite at least one P1-or-worse execution gap; "several small things land just below ceiling" is the band-9-misread pattern translated up one band.

**Band-9 clarifier: sharp execution is a gate, not a summary.** Band 9 requires "unusually sharp execution" as an affirmative finding about the footage, not merely the absence of a P0 or P1. **Three or more P2s concentrated in the same dimension** defeat band 9 on their own: the band-10 clarifier's "P2s are strengthening notes" governs P2s *spread across* a relationship that otherwise works, not a cluster documenting one competency failing repeatedly. When a critique's own dimension walkthrough describes a competency as absent or inconsistent across a multi-minute scene, the score must carry that even where no single instance rose to P1 — a walkthrough that reads "nothing dims, spotlights, or releases from 5:48 on" is not describing a blemish. Aspiration raises the ceiling an experience is reaching for, never the floor its execution has earned; a high-concept experience with weak execution lands in 7–8.

**Band-9 clarifier: evidence caps gate labels, never bands.** A dimension held at `Credible` by an evidence cap (legible memory, first-person copy, label-credit) SATISFIES band 9's "all dimensions credibly satisfied." Treating one capped dimension as a band blocker converts the holistic score into a min-over-dimensions function, which the holistic rule below forbids. Caps decide how high a dimension's label may go; the band reads the whole relationship.

**Band 7–8 clarifier: the two experience competencies are part of the band definition.** Band 7–8 says the teammate "orchestrates the human's attention, and creates moments where the human contributes irreplaceable value." When the critique's own walkthrough reads Orchestrates attention as Weak on the floor AND Empowered human as Weak (the gopher test or the switchboard pattern), the score lands in 5–6 no matter how strong the proactive, trust, or memory moments are. Strong moments raise the ceiling the experience is reaching for; they do not repair those two floors. Name both in the verdict as the distance to 7.

The score judges the depicted experience at its declared fidelity — desirability, not feasibility or viability. Scripted, choreographed backends never lower the score.

**Scope clarifier: a pattern study is scored on the pattern it studies.** Not every artifact depicts an end-to-end teammate relationship. A short exploration (roughly under two minutes) that demonstrates one family of interaction — a set of gestures, one attention mechanic, a single sensing channel — with no goal-to-outcome task arc is a **pattern study**. Decide which kind of artifact you are scoring before you score, and state the read in the verdict's scope note ("I read this as a one-minute study of gestural interaction, not an end-to-end flow"). For a pattern study:

- The holistic integer judges how humorphic the studied pattern is and how well it executes, informed by the dimensions the study exercises.
- Dimensions the study does not set out to exercise are marked **Not in scope** in the dimension walkthrough. They neither raise nor lower the score and generate no findings.
- The chassis caps (dashboard, redundant chat, deterministic flow), the band 7–8 two-floor clarifier, and the switchboard cap on Empowered human do not apply. They are claims about a whole relationship, and a pattern study does not depict one. The surface the pattern acts on is a prop, not a chassis.
- A pattern that removes technological mediation and executes cleanly lands in 7–9. A 10 still requires a novel humorphic dynamic.

At 9, the only distance to 10 is the novel-dynamics ceiling. When explaining why a 9 is not a 10, name what a 10 would add — never staging, fidelity, or "choreographed rather than exercised" observations. And when the footage DOES carry a novelty candidate, a granted 10 is written affirmatively: "It's a 10 because [the candidate dynamic] is a genuinely new collaboration pattern executed at ceiling — nothing in the catalog covers it." Denial is not the default move; it is one of two verdicts, each of which must be argued from the footage.

**Chassis caps (score the floor, holistically).** Two structural patterns cap the holistic score at 3–4 (agent-shaped tool) no matter how strong individual moments read:

- **Dashboard chassis.** The primary working surface is a stat-card dashboard, run table, or console-style resource list, punched up with AI moments. Weak floor-scored attention is not one dimension to offset with strengths elsewhere — it is the chassis the whole relationship lives in. A deterministic-looking run history or resource list is the tell that agentic AI was grafted post facto onto a tool; do not credit such surfaces as continuity strengths.
- **Redundant chat.** A command chat exists but every demonstrated interaction is a button click; the chat narrates while buttons drive. "Suspiciously simple" button-only flows beside an unused chat input read as AI garnish, not a working relationship.

A third structural pattern caps the holistic score at ~5 (the floor of emerging teammate) no matter how strong individual moments read:

- **Deterministic-flow chassis.** The teammate does real staged work and the chat carries genuine exchange, but the interaction model that moves the human through the experience is click-driven and predetermined: predictable-choice chips, click-to-reveal gates on requested work, coach-mark tutorials steering each step. Intelligence seeping through a button-pushing chassis is emerging-teammate at best — strong consent and staging copy cannot lift it into teammate territory (7+), because the human's demonstrated role is still advancing a flow rather than collaborating inside one.

**Demonstrated-path test (how to apply the deterministic-flow cap).** Apply the cap to the path the human actually walks, not the affordances on screen. Classify each demonstrated human move as either a predetermined beat (predictable-choice chip, next/confirm/click-to-reveal gate, binary A/B button, coach-mark advance, or a typed answer to a question the system itself posed) or a directive contribution (a genuine fork where reasonable people diverge, or an unprompted typed direction or edit that changes the work itself rather than advancing the flow). When predetermined beats dominate the walk — roughly four of every five moves or more — the cap applies even when provenance labels, honest-limits copy, and consent evidence are exceptional; an unused free-text box or an offered-but-declined autonomy option cannot lift it, for the same reason we never credit an inspectability affordance without inspecting it: the walkthrough is the evidence, in both directions. The canonical form is the step-by-step confirm walk — "go step by step, check each view" is a wizard even when delegation was on the menu — and one or two outcome-changing typed moves inside an otherwise click-through walk do not break the dominance. Genuine forks still earn their consent credit at dimension level; the cap governs only the holistic ceiling. For walks too short to count meaningfully (fewer than ~5 human moves), judge the beats' character directly instead of the ratio.

**Deterministic-flow clarifier: the cap is a ceiling at the emerging band, not a pin at 5.** When the deterministic-flow cap applies, the score sits in 5–6. It lands at 5 when the chassis is all there is, and at 6 when real teammate design shows through it: an opening that pushes one recommendation with a reason, a walkthrough that takes a stance, an adoption bridge back into the teammate (see `mental-model.md`), a briefed handoff. The cap still blocks 7+.

**Button-shadow test (the key deterministic tell).** Across the demonstrated walk, ask of every typed or spoken human contribution: was its content already represented on screen as a button, chip, or menu option? When nothing the humans type or say exceeds what was already clickable, the natural-language layer is a veneer over a conversation tree — the experience is foundationally deterministic with trappings of humanism on top, and this counts as chassis evidence toward the deterministic-flow cap even when individual teammate moments are strong. The inverse also holds: typed direction that no button anticipated (an unprompted scope redirect, a correction, a counter-proposal) is the strongest single signal against the cap. In Mode V, where clicks and cursor telemetry are structurally absent, do NOT default toward crediting directive moves — a chat bubble shown on screen does not establish that typing (rather than chip-clicking) is how the experience is actually driven, so state the uncertainty and weigh the cap on the affordances visible across the arc.

## Dimension anchors

Eight dimensions: the six traits of the September 2026 ontology — **Invested, Aware, Discerning, Proactive, Adaptive, Trustworthy** — plus two experience competencies Humorphism owns and measures directly, **Orchestrates attention** and **Empowered human**. Use the anchors as qualitative guidance, not arithmetic. The score is a holistic judgment informed by all eight, not their average.

Migration note: older critiques may reference the previous dimension names. Map them via `mental-model.md`'s table (Outcome → Invested; Collaboration → Aware + Discerning; Team membership → Adaptive + Aware).

Dimensions are the buckets; finer-grained **principles** ladder up to a home dimension (e.g., progressive disclosure and attention guidance under Orchestrates attention; unified locus of intelligence under Aware in `mental-model.md`). New criteria join as principles under an existing dimension unless they genuinely have no home. When a finding concerns a named principle, cite the principle, and let the dimension's walkthrough entry carry the dimension.

### Invested

Understands the person's goals and cares whether the work succeeds — chief-of-staff-level investment, felt from the first beat.

- **Weak:** generic help, task completion, or feature usage; an automation flow that never shows it knows the person's goals.
- **Credible:** a clear durable problem and the person's goals visibly guide behavior; the teammate shows what it knows about the person and proposes toward their goals before being asked.
- **Strong:** the goals visibly drive prioritization, initiative, and scope decisions; the human feels the teammate is working for them and invested in their success.

**Objective is not goal.** What the person just typed, asked for, or is building right now is an objective. A goal is the long-horizon thing the objective serves: the career they are building, the capability they want, where they are yearning to grow. Behavior that is well organized around the typed objective (mirroring the request, scoping it, filling its gaps) is tactical, and tactical alone is **Weak** here even when it is sharp. Credible needs on-screen evidence that the teammate knows the person beyond the current request and lets that knowledge shape what it proposes. Nothing about the person that the teammate could have learned only by getting to know them means nothing is invested, however competent the help.

### Aware

Reads the person, the situation, and the surrounding context, and engages accordingly.

- **Weak:** command-response with no reading of the room; generic greetings, context-blind timing, human costume.
- **Credible:** multiple awareness behaviors are legible — it knows whose context it inhabits, times its interventions, and carries context through handoffs.
- **Strong:** the AI reads the situation and shifts naturally among acting, asking, explaining, and receding, at the right moment, on the right channel.

**Sits beside you.** The test for this dimension is whether the human feels the teammate is right there next to them, reading the room. That reading comes from whatever cues the experience has, and it does not need multimodal hardware: where the cursor has been lingering, what was hovered and abandoned, which surface the person came from, how long they have been on this screen, what they tried before. An experience that carries none of that context, and engages identically no matter what the person was just doing, is Weak on this dimension even when its timing rule fires at a sensible moment.

**Awareness is calibrated, never configured.** A presence, proactivity, or awareness dial with named levels ("Silent / Quiet / Attentive / Balanced / Proactive", a 0–100 coaching slider) counts against this dimension and against Adaptive, never for it. Nobody tells a human colleague how aware to be with them; a teammate calibrates through interaction, in many small adjustments, and builds a mental model of the person that way. A menu of awareness levels is a vending machine, and a critique must not credit its level descriptions as "one-line contracts" or as a strength. See **Awareness dial** in `anti-patterns.md`.

Six **social-conduct principles** ladder up to this dimension (align-before-acting is shared with Trustworthy and Discerning; lead-with-the-read lives under Discerning). These are the manners of a teammate in a room of humans, and they are finding material even when the loop structure is excellent:

- **Turn-taking judgment** — in a multi-human conversation the teammate shows a visible basis for when it speaks and when it waits (e.g., holding until the other stakeholder has weighed in). Replying instantly and at length to every human message is a violation.
- **Direct address** — it speaks TO present humans in the second person ("Sarah, it sounds like you want…"), never ABOUT them in the third person ("Sarah wants…") while they are in the room.
- **Align-before-acting** — before acting on people's behalf (checking calendars, scheduling, outreach), it names the tension it noticed, gets an explicit acknowledgment beat (a thumbs-up, a "yes"), and then acts. Initiative that skips the acknowledgment reads as presumption, not proactivity. Inside bounds the people involved already set for that kind of action, it acts and then says what it did (see **The human sets the bounds** under Empowered human).
- **Situated presence** — it knows whose screen and context it inhabits and addresses that person by name ("Morning, Sarah" on Sarah's workspace), never a generic greeting to an anonymous room.
- **Handoff continuity** — when work passes between agents and humans, context travels with it. The receiver visibly arrives briefed: they never re-ask a question whose answer was already established, and they signal briefed-ness ("I've been filled up on the details") before asking anything new. Re-explaining is the IVR-transfer failure, translated.
- **Reaction placement** — on chat surfaces, acknowledgments and reactions attach at the conversation's leading edge. Communication flows vertically downward: when the human sends a new message, the teammate's acknowledgment lands on or below that message — never as a reaction stamped onto an earlier, superseded bubble, where the human is not looking and would not think to look. Reacting upstream is a legibility violation even when the semantic target is technically the older message.

Cite the principle in findings; the dimension's walkthrough entry carries the dimension.

**Interruption etiquette.** An unprompted card ("I drafted 4 notes", "results are ready") is judged on three things: it arrives at a natural break (the human has finished a step, not mid-step), it says why now, and it nominates one first move instead of presenting every item at equal weight. Credit the work behind the card under Proactive; judge the card's timing and ranking here. A card that interrupts with no reason, or offers a co-equal list, is an Aware finding even when the work is good.

### Discerning

Exercises judgment, takes a stance, and distinguishes what matters from what does not.

- **Weak:** agrees with everything, relays without opinion, escalates by procedure, treats all information as equally important.
- **Credible:** offers a point of view when it has one, pushes back with reasons when the human's request conflicts with their goal, and separates what matters from noise.
- **Strong:** visible judgment throughout — it weighs the person's stated goal against the obvious default, holds a position under pressure when the evidence supports it, and concedes cleanly when it does not.

**Pushback with reasons is the signature behavior.** This is where trust visibly forms in demos, and it is the single clearest differentiator from an agreeable tool. The teammate holds the line, and the human can't override it, when a request is illegal, outside its scope, or drops something absolutely necessary ("I'm keeping data prep in — the labs won't run without it"). On the human's own choices, its role is advisory. It states its view and the reason, then hands the choice back ("I'd hold off. That's $140 over your budget. Want to keep looking?"). Credit demonstrated pushback here and its trust effect under Trustworthy. Blocking the human's own choice until they override it is a finding under Empowered human.

**Lead with the read** — when escalating or briefing, the teammate opens with its hypothesis ("I think someone's passing a forged check"), then layers evidence as the human asks. Opening with a data summary and letting the human re-derive the conclusion the agent already reached is information routing, not collaboration. An escalation also names why THIS human is needed — the ambiguity, tension, or judgment call the agent could not resolve itself ("I need your read on X, which I can't figure out"). An escalation whose only visible basis is procedure ("policy requires a human") with the unresolved question nowhere foregrounded is a finding.

### Proactive

- **Weak:** only reacts; initiative is deferred to a future release.
- **Credible:** notices and starts useful work, surfaces relevant needs, and follows up.
- **Strong:** initiative is timely, outcome-driven, self-checking, and calibrated to confidence and interruption cost.

**Pull test:** the teammate asking the human for information it could have gathered itself ("where is the data sitting?" when it could arrive with the bucket options pre-fetched) is a pull moment; count every one against this dimension. Push over pull extends to information gathering, not just action. A teammate also uses waiting time: while long work runs, it fills the latency with the decisions that need the human rather than leaving them to watch counters tick.

**Inferable-question extension (propose, then adjust):** the pull test covers questions whose answer is inferable from context the experience already depicts as connected — a calendar, mail, a CRM, prior history. "How much time do you have today?" is a pull moment when a calendar connector is in the picture; the teammate form is a best-guess proposal the human adjusts ("Looks like you've got about 45 minutes before your 3pm — I sized today's session to fit. Stretch it?"). The ask earns credit only when the answer is genuinely uninferable or the inference is shown and the human is asked to confirm an anomaly.

**Upload fetch-quests (pull-test sharpening):** sending the human to locate and drop in documents mid-task is a pull moment against this dimension, and a claimed search ("two things I can't read anywhere") does not neutralize it — copy asserting work done is copy-washing and carries nothing on its own. The ask earns credit only when the screen shows the search receipts (which sources were queried, what turned up, why the specific item is missing) or when the demo's own depiction makes the human the sole possible source (a whiteboard photo, a paper contract, material from a party outside every shown connection); in a demo that prefills from a CRM, ordinary business documents are presumed reachable. Offering a lighter alternative ("or just tell me the gist") does not erase the pull. This does not cover the human voluntarily handing the work object over at the start of the engagement ("review this contract"), or asks to connect or authorize a source — those are consent moments, not fetch-quests. Candid-limits framing around the ask may still count toward Trustworthy; it cannot buy back Proactive.

**Predictable-choice test:** offering chips or buttons whose answer any reasonable person would give the same way ("Want to see what I found?" → "Show me the signal") is not consent — it is friction that demotes the human to a button pusher. When the choice is predictable, don't ask; act. Count every predictable-choice chip against this dimension AND against Empowered human. (Genuine forks — where reasonable people would diverge — remain consent moments and are credited.)

**Scope: acknowledgment queues in dead time are latency choreography, not pull.** When the experience deliberately surfaces low-stakes acknowledge-only items during declared idle moments (a commute, an elevator wait, a render), the swipe/tap acknowledgments are the human choosing to spend dead time on triage-weight work — the teammate is filling latency with appropriately sized items, which is credited under Proactive, not counted against it. The predictable-choice test targets conversational and consequential forks where the ask interrupts real work or gates work the human already requested. Do not file an acknowledgment-queue beat as a predictable-choice or pull finding unless it interrupts focused work or the items plainly warranted the teammate acting alone without even a receipt.

**Chips-hidden-freetext test:** chips at a fork earn consent credit only if the fork passes the predictable-choice test AND the screen visibly invites nuance at that moment — a "say it your way" affordance beside the chips, on-screen message copy asking for it, or a composer the walkthrough has already shown overriding chips with typed direction (voiceover saying "you could type here" carries nothing). Placeholder text idling in an input box is not an invitation, and a nuance affordance never exercised anywhere in the walkthrough invites but does not prove — it cannot convert predictable chips into consent. This test applies to conversational surfaces, where natural language is the promise; on canvas or settings surfaces, edit-in-place and counter-proposal count as the nuance path, and typed tweaks and toggles stay fine there. Sparse typed answers do not neutralize the chassis read either: free text that only fills the wizard's current field is form-filling in disguise — the deterministic-flow cap lifts only when typing visibly redirects what happens next, not just what gets generated.

**Personalized-chips test:** a suggestion chip earns credit only when it visibly belongs to THIS person — grounded in their stated goal, history, or context, so the human feels "that suggestion was generated just for me." Fixed chips that would render identically for every user are decision-tree evidence: they reveal a pre-authored conversation graph, count toward the deterministic-flow chassis, and turn the opening beat into a menu. The distinction is legible on screen: "Pick up where you left off with SageMaker deployment — you passed data prep Tuesday" is a personalized chip; "Create a learning plan / Browse tracks / Take an assessment" is a menu wearing chips.

**Never leave the human dangling:** delivering a diagnosis and then going silent is incomplete initiative. The teammate ends with somewhere to go — a judgment-inviting question ("What's your instinct here, given who these learners are?") or a drafted next move. If the human has to compose the direction from silence, that is the human rescuing the flow; credit their judgment, never the design.

### Adaptive

- **Weak:** resets each session or offers shallow personalization; an ephemeral capability with no persistent identity.
- **Credible:** the same teammate persists across sessions, modules, and surfaces; preserves history, incorporates feedback, and changes behavior.
- **Strong:** makes visible goal-aware judgments that improve with team experience and can explain what changed.

**A team of two is a team.** One human plus one persistent AI teammate satisfies the relationship side of this model; multi-human or multi-agent context strengthens it but is never a precondition. What the continuity evidence actually tests is that the AI is a *persistent entity you build a relationship with* — not one of the ephemeral sub-agents that get spawned for a task and vanish. The load-bearing evidence is the same teammate, with the same accumulated context, showing up across sessions, modules, and surfaces. Never dock this dimension (or cite it as distance to the next band) solely because the demonstrated relationship is one-on-one.

**Continuity of existence off-screen.** A teammate reads as an entity with its own point of view that persists while the human is away. It works, watches, and forms opinions, then volunteers what matters when the human returns. Evidence requires visible consequences of that between-session activity. Voiceover or first-person copy that claims "while you were out" caps at `Claimed` unless the interaction shows the work, changed state, or informed stance.

**Archive is not memory.** Dated lists of what happened ("Saved 5d ago", "Your prompt at the time", a prompt history with timestamps, a last-session card that stamps "2 days ago") are archival work, the way a computer files the world. They are not evidence of a teammate that remembers. Memory in a teammate looks like context recalled in situ: the situation the earlier decision was made in, why it mattered, and how it bears on what the person is doing now, raised at the moment it is relevant rather than shelved for the human to browse. Do not credit Adaptive for meticulous history; credit it when the history changes what the teammate says or proposes right now.

**Adjustment → inference beat:** when the human applies a tweak (a toggle, a typed threshold), a credible adaptive teammate shows intelligence about it — it infers why the human made the call and offers to carry it forward to future runs. Logging the adjustment ("Applied ✓") without engaging with it is personalization theater's quieter sibling. Toggles and typed inputs are legitimate interaction for domain experts; the adaptive question is what the teammate learns from them.

**Learned rules must show up in the work.** A ledger of learned rules ("learned over 212 visits") earns legible-memory credit under Trustworthy. It earns Adaptive credit only when the footage shows the experience reshaped by those rules at the moment they act. The best evidence is a visible before-and-after (day zero versus day thirty, or a mark on the paragraph a rule shaped). A long flat list is also hard to steer: rules the human can navigate are clustered into a few meaningful groups, not listed one by one.

### Trustworthy

- **Weak:** opaque actions, blanket access, fake certainty, or irreversible automation.
- **Credible:** work is inspectable; uncertainty, permissions, consent, and recovery are handled.
- **Strong:** the teammate verifies before consequential action, proves safety, earns broader delegation, and — in shipping-fidelity experiences only — stays candid about staged versus real behavior. Never require a vision film to acknowledge its own staging; within the fiction, the AI is real.

**AI self-identification.** At first contact with any human who has not met it before, the teammate identifies itself as an AI, plainly ("Hi, I'm ___, an AI teammate"). Absence of the self-introduction in a first-contact moment that the demo depicts is a Trustworthy finding — a teammate that lets a customer assume it is human has spent trust it never earned.

**Provenance on demand, not on display.** Inspectable means the human can reach the source when they want it, at the claim it supports: a source chip that expands, a hover on the phrase. It does not mean every section carries its source line at all times. Always-on provenance earns no extra trust credit; count it as attention load under Orchestrates attention. A per-answer receipt footer ("Tools used: …", API names, call logs) shown on every answer is always-on provenance however small it reads, and earns no trust credit. Trust built by volume is the stack-of-citations answer to a simple question, and it is a finding in its own right. Credit the telescopic pattern (`mental-model.md`): the claim is stated plainly and its sources open in place.

**A boundary statement earns its credit once.** A safety or autonomy statement ("Reads run right away; anything that changes data waits for your approval") earns its trust credit the first time it is shown. If it keeps full weight on every screen after that, count it as attention load under Orchestrates attention, not as continuing trust. The teammate version says the rule once, shrinks it to a small persistent marker, and raises it again only when an approval is actually pending.

**Legible memory.** When the teammate records a rule, preference, or commitment, the record lives in a visible and inspectable repository. The human can verify the record, correct it, and spot conflicts. A verbal acknowledgment with no inspectable store caps this dimension at `Credible`. When the human states a durable rule, the teammate offers to save it. The teammate records it with consent. The human does not need to initiate the save.

An inspectable store earns legible-memory credit for its inspectability only. A store whose entries are timestamps and titles, with the recall left to the human, is the archive described under Adaptive above; it does not additionally earn Adaptive, and the critique should say what the teammate would do with those entries instead of listing them.

For a produced, single-session vision demo, this cap holds the dimension label and routes the observation to Things to improve and What-I-could-not-see — it does not additionally suppress the holistic score of a demo whose demonstrated loops all close. Score what was shown: the silent-affordance census rule and the no-counterfactual rule outrank the memory pass when they conflict, and a never-opened surface can never carry a score-defining finding.

### Orchestrates attention

Two principles ladder up to this dimension: **progressive disclosure** (information is sequenced — one thing at a time, entering when relevant) and **attention guidance** (the eye is actively directed to what the teammate is referring to right now, e.g., each option spotlit as it is named). Cite which principle a finding concerns.

- **Weak:** multiple cards, panels, or messages compete for attention simultaneously; information dumps; the eye has no clear focal point; the teammate talks about on-screen elements without any visual cue tying words to pixels.
- **Credible:** one primary element commands attention at a time; secondary elements fade or defer; when the teammate names or lists things, the referenced element is visually raised or highlighted in sync.
- **Strong:** the interface mirrors human conversational turn-taking and pointing — important things enter the field of vision when relevant, the spotlight follows the teammate's speech and releases when the moment passes, and the rhythm matches what the human can absorb.

A third principle ladders up here: **just-in-time disclosure** — contingency content (objection-handling cards, suggested replies, reference material) appears with zero latency at the moment it becomes relevant, never pre-staged on screen "in case." Pre-disclosure is cognitive load; the humorphic move is the chief-of-staff note-slip (see `mental-model.md`).

A fourth principle ladders up here: **disclosure includes recession** — progressive disclosure governs exits as well as entrances. Content from an earlier beat (a welcome headline, an onboarding hero) foregrounds, recedes, and disappears once the work begins; the current center of work gains real estate as it becomes the focus. A stale headline persisting beside live work is the same violation as five competing cards. And when the teammate introduces options in speech, each referenced affordance is emphasized in sync — the button glows as it is described. Recession applies to the chat rail too: earlier bubbles — especially bold-heavy ones — visually recede as new content streams, so the newest message is never fighting its own history for the eye.

A fifth principle ladders up here: **arrival beat — speak, then show.** At session start the teammate's greeting owns the first moment; the evidence enters after, and because, the teammate speaks. The door-knock model: a colleague says "we've got a problem — down 23% below target," THEN hands you the document. A red alarm card and a chat greeting landing simultaneously means the card wins and the teammate is talking to nobody — an attention violation at the exact moment the relationship opens.

A sixth principle ladders up here: **the canvas breathes** (extends disclosure-includes-recession): as the center of work shifts from beat to beat, the region where the work is happening gains real estate and idle regions recede — the layout should feel composed at runtime for the task, not fixed at design time. The violation is a starved workspace observed across shifting beats: the action crowds into one cramped pane while another holds fixed real estate that serves no current beat — merely updating on click does not by itself earn that space. A stable region is NOT idle if it holds the current deliverable, live-updating teammate output, or content the human is actively comparing or monitoring; spatial stability kept for those reasons is a strength, and the chat-rail-plus-canvas split is not itself a violation when the canvas is where the work lives. Any depicted mechanism counts (expansion, collapse, focus emphasis — hover is one example, never a requirement); do not credit layout animation for its own sake, and never fault the absence of an expansion affordance that no depicted moment needed. This is a floor-scored attention finding, not an independent score cap.

A seventh principle ladders up here: **review-progress legibility.** When the teammate hands over work for review, flags clear as the human disposes of them — a reviewed section grays on check or X, and remaining action items stay lit. Everything flagged at once with no done-state forces the human to triage and re-triage; differentiated badge types ("needs review" vs "your input needed") do not excuse the missing disposal mechanic.

An eighth principle ladders up here, under attention guidance: **consequence-weighted emphasis.** Visual weight must track consequence. The most consequential sentence on a surface — a synthesis, a verdict, a recommendation — may not render small, low-contrast, or buried among operational detail. A buried verdict is an attention finding even when its timing is right.

A ninth principle ladders up here, shared with Trustworthy: **change legibility (show the diff).** When the teammate revises work the human has already seen — a plan, a draft, a configuration — the deltas are visually marked as the revision lands: struck-through removals, a temporary glow or highlight on what moved or changed, additions visibly new. Re-rendering the revised artifact whole and leaving the human to parse what changed puts the diffing work on the person; a good teammate takes out a highlighter. The emphasis is transient — it releases once the human has seen the change, per attention-guidance release rules.

**Score the floor, not the peak.** Judge this dimension by the worst common screen, not the best orchestrated moment. One beautifully staged reveal does not offset a home surface that is an information buffet, or an urgent interruption that leaves the rest of the screen fully competing for attention (an escalation that matters grays out the world behind it).

**A headline is not a focal point.** A strong lead sentence does not earn "one primary element commands attention" when the surface under it is dense: stacked sections, source lines on every block, several buttons or links of equal weight. Judge the whole surface the eye must sort, not its first line. Ask: what can the human safely ignore on this screen, and does the screen make that obvious? If the answer is "nothing" or "it doesn't say," the screen is an information buffet whatever its headline says. An overlay that leaves the full-strength working surface lit behind it belongs in the same count: when the teammate takes the floor (recording, an urgent card, a review), the world behind it dims.

**Entry-surface buffet:** the landing screen counts as a common screen for the floor rule, so ask of it "what is the ONE thing this screen wants the human to do first, and does it say why?" A landing surface that pitches several start paths at co-equal weight with no stated first move — a resume card, a preset list, and a chat bar all shouting at once — is an information-buffet violation, and per-path polish never repairs it: craft inside the options is not opinionation among them, so even an impressive resume-with-status card earns nothing here unless the screen or the teammate's own on-screen arrival greeting nominates it as the first move. It is NOT a buffet when one path is clearly privileged with a reason ("You're 80% through the audit — pick up here"), when the arrival greeting directs attention to one path as it speaks, or when a genuine fork is presented ranked with a stated recommendation; tucked-away or secondary affordances do not count as competing paths (a chat bar nobody uses is instead the redundant-command-chat tool tell).

Anti-pattern: if five cards are all competing for attention at once, that is a violation. A dashboard that lays out to-dos, announcements, and metrics with no opinionated stance on what to look at first is the same violation as a home surface. A humorphic teammate says one thing at a time, points at what it is talking about, and the screen should too.

### Empowered human

One dimension holds both halves of the human's side of the relationship: does the experience create moments only a human could supply (irreducible human value), and does the human come out more capable than they went in? The two questions overlap too much in practice to score separately; a gap in either weakens this dimension.

- **Weak:** the human's capability is unchanged or diminished; they supervise mechanics (prompt, review, approve), and no moment calls on uniquely human faculties (taste, empathy, creative judgment, discernment). Every contribution they make could be replicated by a script or rule; their role could be automated away.
- **Credible:** AI carries mechanics while the human supplies direction and judgment, and the experience creates at least one moment where the human's instinct, creativity, empathy, or discernment visibly shapes what happens next.
- **Strong:** the experience creates higher-leverage human work, the person steers the relationship rather than supervising every step, and they regularly exercise faculties (taste, philosophical judgment, creative direction, emotional intelligence, ethical reasoning) that feel essential and irreplaceable afterward.

The test: after the interaction, does the human feel "no one could take my job" because they did something genuinely special? If the human's only moves are confirm, supply information, or say yes — this dimension fails regardless of how smooth the flow is.

**Evidence gate:** `Demonstrated` on the irreducible-value half requires an on-screen moment where the human's judgment visibly changes the outcome — corrective ("wait, individual accounts can be LLCs"), creative, or discretionary. A reserved-decision structure in the data model is `Supported` at most; a voiceover asserting "the human adds their uniquely human touch" is `Claimed`. A human whose on-screen moves are ratifying recommendations and relaying lookups the agent could run itself (the switchboard-operator pattern) caps this dimension at **Weak** — that is human washing, the flow will eventually be automated away, and the holistic score should land in emerging-teammate territory (5–6) no matter how polished the rest is.

**The rescue caveat:** a human composing direction from scratch because the teammate went silent is NOT design-earned value. Check what the design did to invite the judgment: if the diagnosis ended with a dangling silence and the human had to figure out that a reply was even wanted, the judgment moment belongs to the human, not the experience — credit the dimension no higher than `Supported` and write the dangling beat as a Proactive finding.

**The gopher test.** Ask what the human has to do to find the call they need to make. If they must scan, scroll, or cross-reference a dense surface to work out what matters, the teammate has organized information without taking a stance, and the human is doing the computer's work. That is the switchboard-operator family and caps this dimension at Weak. The credited pattern is the attending-and-residents model: the teammate works the problem backwards, pitches its read and the alternatives, and leaves the human the judgment call only they can make. Staying silent so the human can do their own work (an ambient scribe in an exam room) is Aware credit, not credit here.

**The human sets the bounds.** Direction, constraints, the bounds of experiments, and budgets come from the human, who stays accountable for the outcome. Inside those bounds, the teammate makes the calls and moves the work forward without asking each time. The bounds stay in view as a small marker while it works (see **A boundary statement earns its credit once** under Trustworthy), and the human can change them at any point. When its own next step would cross a bound, the teammate stops and asks. Bounds the teammate hides or overrides are a finding here and under Trustworthy. A teammate that brings every in-bounds call back to the human is the switchboard-operator pattern, and it caps this dimension at Weak.

## Humorphism vs general craft

A finding is humorphic when it relates to the simulation or violation of natural human-on-human collaboration dynamics. General UX, visual design, accessibility, or presentation issues that don't affect the collaboration relationship belong in a separate "General Craft Notes" section, never mixed into humorphism findings.

Examples:

- An avatar that grows larger as the human speaks (simulating active listening) → humorphic, even though it's motion design.
- A status card with terse mechanical copy while the voice carries warmth → general craft (unless the dissonance breaks the sense of a coherent teammate presence).
- Text appearing on screen before the avatar delivering it has materialized (violating conversational sequence: presence, then speech) → humorphic.
- Five competing cards with no focal hierarchy → humorphic (progressive disclosure violation).
- A button with an unclear hover state → general craft.

When in doubt: does this finding affect whether the experience feels like interacting with a good colleague, or does it affect whether the interface is well-made? The former is humorphism; the latter is craft.

**Respect the depicted persona.** Never second-guess the depicted persona's stated preferences, chosen widgets, or data choices — at any tier, including craft notes. Sample-data plausibility against a persona is not critique material; the persona's briefing is theirs to define.

## Severity

- **P0 - Relationship-breaking:** deception, unsafe autonomy, hidden consequential action, or a model that fundamentally disempowers the human.
- **P1 - Teammate-defining:** a gap that materially keeps the experience on the tool side.
- **P2 - Strengthening:** an improvement that makes an existing teammate behavior more coherent or credible.

**Grade the pattern, not the instance.** A defect that recurs across a scene is a different finding from the same defect appearing once, and severity must reflect that. Specifically for attention orchestration: a single element overstaying its relevance is P2, but a surface that never shifts weight as the teammate speaks — nothing dims, spotlights, recedes, or is released across a multi-beat scene — is **P1**, because the human is left to locate the referent themselves every time, which fails the competency rather than blemishing it. Headline such a finding on the pattern; filing it under the most conspicuous single instance (a lingering headline, one stale card) understates it and hides it from the verdict. The same escalation applies wherever a dimension's core move is absent throughout rather than imperfect once.

Prioritize by impact on the relationship, not visual prominence.

## Finding format

```markdown
### [P1] Finding title

**Evidence:** [specific file/state/interaction]
**Level:** Demonstrated | Supported | Claimed | Missing
**Tool behavior:** [what the current model forces]
**Why it matters:** [relationship or outcome impact]
**Teammate direction:** [concrete alternative]
**Route:** `/humorphizer <command> <target>`
**Confidence:** High | Medium | Low
```

## Critique report format

The critique is one document with two audiences. The top half is written for the designer — scannable, editorial, complete on its own. Everything below a horizontal-rule fold is written for the fixing agent and the record — detailed, provenance-heavy, as long as it needs to be. Reduce the top half aggressively; never truncate the bottom half to save space.

**Top half (for the human):**

1. **Bare score line.** `## Humorphism Score: N/10` — the integer only. Never print the scale-band label ("Exceptional teammate") beside the score; the bands in the table above are calibration anchors, not verdict epithets.
2. **Verdict paragraph.** Lead with the editorialization — "This strikes me as an experience conceptualized teammate-first" (or wherever on the tool–teammate spectrum it lands) — followed by the evidence-basis disclaimer in brief parentheses: "(judging from the video alone; I had no code or live build to probe)". **The editorialization characterizes the interaction model that PREVAILS across the demo's arc — never its best moments and never its worst.** For a pattern study (see the scope clarifier above), what prevails is the studied pattern itself, never the host surface it acts on. An experience whose strongest beats are true teammate moments is still "a deterministic wizard with teammate moments" when the wizard is what moves the human from beat to beat; equally, one tool-like skeuomorph inside a relationship that otherwise works must not drag the characterization down to the lowest common denominator. Ask which patterns and movements predominate over the whole walk, and let the exceptional moments (good or bad) appear as flagged exceptions inside that read. **"Conceptualized teammate-first" is a claim about the frame, not the features.** Write it only when the teammate is what the product is: the relationship is the frame the human works inside. An AI experience grafted onto a host tool or host agent (a panel, a plugin, a second assistant beside the one that does the work) is an addendum, however strong its individual moments, and the characterization must say so ("an add-on to the product's chat with teammate moments"). Where the experience introduces a second AI teammate beside a host agent, the verdict should also ask why it is separate at all: a person does not want two colleagues where one would do, and the split is a product-level unified-locus question (see **Grafted companion** in `anti-patterns.md`). Still within the verdict paragraph: then one highest-level sentence naming what weighed most into the score. Then the distance to the next band, folded into the same paragraph: "It's a 9 and not a 10 because it introduces no novel humorphic dynamic, although it executes the known patterns very well." At 9 the only legal distance to 10 is the novel-dynamics ceiling; undemonstrated branches and open questions are NOT distance — they go to Things to improve. A "what holds it back" clause may cite only findings licensed by a named reference principle; taste calls without a licensing principle cap at P2, live in Things to improve, and never gate the score or enter the verdict — the verdict paragraph is an amplifier, and anything reaching it reads as score-defining.
3. **Dimension walkthrough.** A numbered list covering all eight dimensions. Each entry: the bold dimension name plus an editorialized characterization that says what KIND of strength or weakness it is ("Proactive -- it convenes, it doesn't just flag", "Adaptive -- it changes while you watch"), then EVERY counting evidence moment with its timestamp — exhaustive, never a 2–3 sample. When a dimension has a shortfall, flag it inline in the same entry ("Where the proactivity overreaches: it acts on their calendars before anyone agrees the tension deserves a session"). Dimensions with nothing counting against them carry no flag; never manufacture balance. **Weight the entry toward what a teammate would do differently.** The default failure is the inverse: several sentences on what went right and one closing clause on the gap. Within each entry, the teammate version (what a good colleague would have done here, concretely) gets at least as much room as the credit, and it comes before the closing line so it cannot be skimmed past. Readers need to know how to improve far more than what they got right. Keep detail density consistent across entries — never enumerate surfaces for one adjective while another gets no proof points. This walkthrough replaces the separate evidence matrix, the "what holds it back" bullets, and the "what raises it" bullets; none of those appear as sections.
4. **Things to improve.** The tactical, comprehensive list — every improvement the evidence supports, with a bold lead-in naming the move ("Align before acting on someone's behalf.") followed by the specific beat, its timestamp, and the expected teammate version. Social-conduct observations and open questions (the undemonstrated decline branch, the unclosed loop) live here as actionable beats. As many items as the evidence supports; never pad, never cut for length.

**Bottom half (for the fixing agent, below a `---` fold):**

5. Humorphism findings ordered P0, P1, P2 — a one-line severity legend first, then per finding: tag, a title pairable with its Things-to-improve lead-in, and the evidence apparatus (provenance blocks, inline sketches, next-move commands). The narrative lives in the top half; findings never retell it.
6. General craft notes (separate section, clearly labeled — see "Humorphism vs general craft").
7. What is already working — only when it adds something the dimension walkthrough does not already praise; omitted otherwise.
8. Evidence limits ("What I could not see").
9. Recommended next steps — additive-only (sequencing, re-capture, verification, or a follow-up that was not a finding); a single pointer line when the findings' next moves already cover everything.
10. Staging Notes: Include these only for Mode V produced demos. Add ungraded observations about the red thread, real-world impact, and narration-screen synchronization.
11. General Notes: Include only demo-execution issues. Do not grade these notes or add severity.
11b. Anti-pattern & tool-behavior harvest: candidate tool-era patterns not yet in the catalog plus existing anti-patterns that fired cleanly — ungraded, no score weight (see `critique.md` Section 9c). Every critique feeds the catalog; the catalogs are the foundation future critiques stand on.
12. Source metadata, frame citations, frames-read receipt, mode banner, timestamp, docs consulted. Keep all citation apparatus below the fold. The top half carries timestamps only.

## Report style

- **Humorphic framing, sparingly.** Where a justification genuinely lands better as a human-workplace parallel, use one: "it confirms its read before acting, the way a teammate repeats an assignment back before running with it." A few per document, only where the analogy adds value — on every bullet the pattern turns into noise.
- **Never "a humorphic experience."** That is a tautology inside a humorphism critique. Say what it is: "conceptualized teammate-first," "built tool-first with teammate moments," etc.
- **No contrastive-parallelism filler.** Constructions of the shape "that's not a claim about X; it's X itself" are banned. State the observation affirmatively.
- **Plain language over jargon.** "Demonstrated adaptation, not asserted adaptation" explains nothing; "the correction happens on screen where both humans can read it" does.
- **Gaps before gold.** In the verdict and in every dimension entry, the teammate's better move is the load-bearing content; praise supports it. If a paragraph reads as three lines of credit and a clause of shortfall, invert it.
- **Bold lead-ins everywhere a list wants scanning.** Every dimension entry and every improvement starts with a bolded summary phrase, then the detail.
- **De-mannered register.** Cut the constructions that read as AI writing rather than a colleague talking. Banned shapes: the fronted-colon thesis ("What weighed most: trust here is earned through behavior, not asserted"), the X-not-Y contrast scaffold ("earned, not asserted", "a relationship, not a feature"), aphoristic fragments deployed as verdicts, and rhetorical repetition for gravitas. Say it plainly and in order: claim, then evidence — "Most importantly, trust felt earned here through behavior. The AI pushes back on Maya's own request and explains why." One idea per sentence. If a sentence's shape is doing the persuading instead of its content, rewrite it as flat prose. Before finalizing any critique, make one de-mannering pass over the verdict paragraph and dimension lead-ins specifically — they are where the mannered register concentrates.

## Audit summary

Every audit should include:

1. Promised behavior versus implementation support.
2. Ingredient coverage: skills, memory, guardrails, sub-agents, and surfaces when visible.
3. Edge-state coverage.
4. Contradictions between UI, prompt, state, and backend behavior.
5. Risks ordered by severity.
6. Evidence limits.

## Post-change verification

Mark each original finding:

- **Resolved**
- **Improved**
- **Unchanged**
- **Deferred intentionally**

Do not silently replace the original critique with a new one. Preserve the before/after trail.
