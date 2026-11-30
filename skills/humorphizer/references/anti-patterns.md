# Tool-Era Anti-Patterns

Use this catalog to name observed behavior and route it to a better transformation. Do not report an anti-pattern without specific evidence.

## Blank-slate assistant

**Tell:** Opens with "What can I help you with?" despite having a defined role.

**Problem:** Transfers discovery, decomposition, and initiation back to the human.

**Direction:** Arrive prepared with the outcome, current context, and the next useful move.

**Route:** `detool`, `proactive`

## Reactive-only invocation

**Tell:** Every useful action begins with a prompt, button, or direct request.

**Problem:** Intelligence remains trapped behind controls.

**Direction:** Notice strong signals, begin bounded work, and surface the result or decision at the right time.

**Route:** `proactive`

## Sparkle-button AI

**Tell:** AI appears as decorative buttons scattered through an otherwise unchanged workflow.

**Problem:** Treats AI as a feature invocation instead of a participant with ongoing context.

**Direction:** Give the teammate coherent ownership and presence across the flow.

**Route:** `detool`, `humorphize`

## Bolt-on chat

**Tell:** A side-panel chat is the only place intelligence can appear.

**Problem:** Forces every collaboration behavior into prompt-response conversation.

**Direction:** Let the teammate act through the working surface, using conversation when it is the right modality.

**Route:** `detool`, `humorphize`

## Fragmented intelligence

**Tell:** Multiple loci of intelligence compete on one surface — an avatar speaks in one corner while a separate command chat, second assistant, or scattered sparkle buttons also offer intelligence elsewhere. The fragmentation can be typographic: the agent speaking in two visual voices (a large hero headline on the canvas AND chat bubbles in a different font beside an avatar) leaves the human unsure where the agent speaks from — that is locus fragmentation even when both voices belong to the same agent.

**Problem:** Fragments the human's mental model of who they are speaking to and where to find it. A human colleague is one person in one place; a split presence is confusing and breaks trust. (One brain across channels — the same teammate via voice, SMS, and canvas — is not fragmentation; the violation is multiple competing loci on a single surface.)

**Direction:** Localize the intelligence in exactly one place per surface. If the avatar speaks, the avatar is where intelligence lives; everything else routes through it.

**Route:** `detool`, `humorphize`, `trustworthy`

## Unanchored narration

**Tell:** The teammate names, lists, or describes on-screen elements with no synchronized visual cue — no highlight, raise, or spotlight tying the words to the pixels.

**Problem:** The human has to hunt for what is being discussed. A colleague points at the whiteboard while they talk; narration without guidance abandons the human's attention.

**Direction:** Spotlight each referenced element as it is mentioned and release the emphasis when the moment passes.

**Route:** `humorphize`, `voice`

## Eager interjector

**Tell:** In a multi-human conversation, the AI replies instantly and at length to every message — no visible judgment about when to speak versus when to wait for another stakeholder.

**Problem:** A colleague who jumps in before the other party has weighed in isn't collaborating, they're dominating. Turn-taking judgment is the most basic social signal of a peer.

**Direction:** Show the basis for the timing: wait for the second voice when the topic concerns them, acknowledge briefly, or hold a synthesized response until the room has spoken.

**Route:** `voice`, `proactive`

## Over-and-out conversation

**Tell:** The conversation is half-duplex. Each party speaks to completion and the other cannot begin until it ends — no way to start talking over the teammate, no signal that it has something to say and is waiting, no visible state for a participant who is listening or about to come in. The floor changes hands only when whoever holds it finishes, like a radio operator saying "over" before the other side knows it may transmit.

**Problem:** Humans interrupt each other constantly in friendly, collaborative conversation — cutting in is a normal, cooperative way to take a turn, not a breach of manners. A channel that structurally forbids it is not a conversation, it is two monologues alternating. The teammate form is not "wait politely for a gap"; it is that an affordance to take the floor exists at all, including aggressively. Note the direction of this failure relative to **Eager interjector**: that anti-pattern is a teammate that seizes the floor with no judgment about timing; this one is a channel where nobody *can* seize it. Both are floor-management failures and both are humorphic, not merely stylistic — the fact that turn-taking is also a normal design problem does not remove it from humorphism's claim.

**Direction:** Make the floor visible and takeable. The participant list should carry live state — who is speaking, who is listening, who has a hand up, who is about to come in. The teammate's own locus should show when it has something to say and is holding it (a shake, a glow, a raised indicator) rather than either staying silent or barrelling in. And a human who starts speaking over the teammate should cause it to yield mid-sentence, not queue behind it.

**Route:** `voice`, `harden`

## Unsituated address

**Tell:** Talks ABOUT people who are present ("Sarah wants faster onboarding") instead of TO them ("Sarah, it sounds like you want…"), or greets a known person's screen generically instead of by name ("Morning, Sarah").

**Problem:** Third-person address of someone in the room treats humans as case data, not colleagues; a placeless greeting reveals the AI doesn't know whose context it inhabits.

**Direction:** Second-person address for everyone present; greet the person whose surface it is, by name.

**Route:** `voice`

## Act-then-align

**Tell:** Takes an action on people's behalf (checks calendars, schedules a session, drafts outreach) before naming the tension it noticed and getting an explicit acknowledgment beat.

**Problem:** Initiative without the alignment beat reads as presumption. The humans never got to say "yes, that's worth a conversation" before their time was committed.

**Direction:** Name the tension ("Mike wants X, Sarah wants Y — we should talk about this"), collect the thumbs-up, then act. The acknowledgment beat is what turns automation into teamwork.

**Route:** `trustworthy`, `proactive`

**Not an anti-pattern:** acting inside bounds the people involved already set for that kind of action, then saying what it did. A teammate cleared to book any open slot in a window it was given books the slot and confirms it. It doesn't ask again. See **The human sets the bounds** under Empowered human in `evaluation-rubric.md`.

## Form-first setup

**Tell:** Long configuration or intake form blocks useful work.

**Problem:** Makes the human translate their situation into the tool's schema before the teammate contributes.

**Direction:** Start with available context, ask progressively, and demonstrate value as access grows.

**Route:** `detool`, `trustworthy`

## One-way workflow

**Tell:** A hard sequence has no natural revision, interruption, revisit, or course correction.

**Problem:** Models collaboration as a transaction with a fixed end.

**Direction:** Keep ownership, state, and revision paths legible throughout.

**Route:** `detool`, `harden`

## Episodic amnesia

**Tell:** Sessions restart from zero or require repeated explanation.

**Problem:** Prevents the relationship from compounding.

**Direction:** Preserve decisions, context, feedback, and working norms with inspectable memory.

**Route:** `adaptive`

## Personalization theater

**Tell:** Changes tone, layout, or recommendations without changing judgment.

**Problem:** Looks tailored but does not become a better teammate.

**Direction:** Use history and goals to make a different, explainable decision.

**Route:** `adaptive`

## Information buffet

**Tell:** The home surface is a dashboard — to-dos, announcements, evaluations, metrics laid out side by side with no opinionated stance on what the human should look at first.

**Problem:** The human does the triage a teammate should have done. Pull replaces push; attention orchestration is delegated back to the person.

**Direction:** Open with the one thing that matters now and why, with everything else deferred behind it.

**Route:** `detool`, `proactive`

## Data-first briefing

**Tell:** An escalation or handoff opens with the case summary — accounts, records, history — and the hypothesis is buried or absent. The human must re-derive the conclusion the agent already reached.

**Problem:** That is routing information, not collaborating. A colleague says "boss, I think someone's passing a forged check," then gives evidence when asked.

**Direction:** Lead with the read; layer evidence conversationally on demand.

**Route:** `voice`, `proactive`

## Unfocused interruption

**Tell:** An urgent escalation pops over a screen that stays fully visible and interactive behind it.

**Problem:** The interruption's own urgency is contradicted — if it matters enough to interrupt, why can the human still browse everything else?

**Direction:** Let the interruption own the screen: gray out the background, release focus when the moment resolves.

**Route:** `humorphize`

## Shape-shifting alert

**Tell:** Same-class interruptions arrive with different signal treatments — one is a modal on the dashboard, the next is a chirp with different colors inside the workspace — with no shared chrome, palette, or sound tying them together.

**Problem:** The human never learns the teammate's signal vocabulary, so every alert has to be re-triaged from scratch. A colleague who knocks one day and bursts in the next is unreadable; consistency is what lets urgency register instantly.

**Direction:** One grammar per urgency class, held consistent across surfaces — and an interruption that matters dims the world behind it wherever it fires.

**Route:** `humorphize`

## Lingering headline

**Tell:** Welcome copy or an earlier beat's hero content stays on screen after the work has moved on ("Welcome, Maya. I'm Sam" persisting beside a live ingestion plan). A persistent greeting counts even when its content is the strongest beat: credit the content and still flag the persistence. Greet, then recede.

**Problem:** Progressive disclosure governs exits as well as entrances. Stale content competes with the current center of work and signals that nobody is orchestrating attention.

**Direction:** Foreground, then recede, then disappear. Give the current focus the real estate the stale content was holding.

**Route:** `detool`, `humorphize`

## Past-tense narrator

**Tell:** The teammate reports actions it silently completed ("I've opened it in your panel on the right") instead of performing them as it speaks.

**Problem:** The collaboration rhythm breaks: the human is told about a fait accompli rather than watching the teammate work.

**Direction:** Announce intent in present tense, then visibly act as the words stream: "Let me open your ingestion status panel so you can see what I'm doing" — the panel opens on cue, with a clear handoff. The agent should feel like it is configuring itself live on the screen.

**Route:** `voice`, `humorphize`

## Chat-rail burial

**Tell:** Detail the teammate references lives in chevron accordions and expandable cards inside the chat rail while the main canvas sits underused.

**Problem:** Violates the stage-presenter model — the chat is the speaker, the canvas is the slides. Burying referenced material in the rail makes the human excavate what should have been presented.

**Direction:** When the teammate mentions an item, open it on the main canvas; the chat carries the voice, the canvas carries the visuals.

**Route:** `humorphize`, `detool`

## Checklist theater

**Tell:** A working-ladder — step lines that stream in, gray out, and collect checkmarks while the human just watches ("Reading your description ✓ / Checking what your policies allow ✓ / Sketching the steps…") — occupies the canvas or the chat during latency. Sequential reasoning-token streams with per-step checkmarks are this pattern regardless of how substantive the individual lines read.

**Problem:** This ladder is NEVER credited, under any dimension. Announcing a fixed sequence of steps in advance and ticking them off says the AI already knew exactly what it was going to do — the work was predetermined, which is how a tool runs a pipeline, not how a teammate thinks. A colleague does not narrate "okay, I'm thinking through this, now I'm going to call this person." Nobody reads the lines, and they waste the space they occupy: clutter plus dead air. Substantive-sounding step text does not redeem the pattern — a ladder whose lines each name a real edit is still a ladder. Trust legibility comes from a different mechanism entirely: reasoning the human can OPEN on demand after or during the work (inspect, question, redirect), not a stream performed at them. A brief status cue that recedes when the work completes is neutral, and an editable plan whose steps the human can remove, reorder, or answer is a decision surface judged under consent, not a ladder. Note for routing: when the prototype gets this pattern from a shared design system, the critique should also note it as design-system-constrained (see `critique.md`, "Note design-system-constrained findings").

**Direction:** Fill the latency with a beat that carries a decision the human needed (per latency choreography); let status be one receding line, not a growing checklist; make reasoning inspectable on demand rather than streamed as steps. Count the moment once — as clutter plus dead air — never twice.

**Route:** `humorphize`, `proactive`

## Template shelf

**Tell:** The experience opens with a browsable menu of pre-built starting points — templates, blueprints, recipes, playbooks, however they're named — that the human must scan and pick from before the teammate engages with their goal.

**Problem:** A colleague never opens with "I have six templates" — they ask what you're trying to do, or arrive with a proposal. The shelf transfers decomposition back to the human and is chassis evidence toward the deterministic-flow cap (it does not cap the score by itself). The scaffold is not the offense: a teammate that hears the goal and says "I'd start from the QBR format we used last quarter — here's a draft" is being opinionated, and naming the underlying template for provenance is credited, not penalized. Flag only a shelf actually depicted on screen — never infer hidden templates behind a natural start — and stand down when browsing or authoring the template library is itself the user's job in the demo, or the human explicitly asked what formats exist.

**Direction:** Abstract templates behind a natural-language start; let the teammate propose the starting shape with a reason, keeping a genuine ranked fork where reasonable people diverge.

**Route:** `detool`, `proactive`

## IVR copy

**Tell:** On-screen copy that teaches the human how to operate the chat — "Want to add a step? Just describe it in the chat and I'll fit it into the plan." The tell is self-reference to the interface machinery ("in the chat", "type", "click a step to edit").

**Problem:** The 1-800 press-4 pattern: a menu of sanctioned utterances mapped to interface outcomes, which tells you the natural-language layer is a veneer — if the conversation were real, people would just know. Copy that offers or asks about work ("Want me to draft the follow-up?"), answers the human's own how-do-I question, discloses provenance or limits, or extends a single open-ended invitation at the start of an exchange is conversation, not IVR. Applies to on-screen interface copy only — narration saying the same thing carries no evidence weight in either direction. When IVR copy sits beside predictable-choice chips, click-gates, or a chat nobody actually uses, count it as corroborating evidence for the deterministic-flow chassis cap; alone it is a Voice finding, not a cap.

**Direction:** Delete the manual; let the conversation demonstrate its own range by acting on the first natural ask.

**Route:** `voice`, `detool`

## Dead-air waiting

**Tell:** Long-running work is depicted as counters ticking up while the human has nothing to do; settings and consent asks arrive stacked at busy moments instead. A "Working on it…" spinner with no visible reasoning is dead air even when it lasts only seconds, and a simple question ("what can you do?") should not need a reasoning wait at all.

**Problem:** The human leaves, physically or mentally. A teammate uses latency; it does not narrate it.

**Direction:** While the teammate works, stream what it is doing in plain words so the human has something to follow. Surface the items that need the human one at a time, with room to breathe, while the run progresses; when the queue is clear and the human is idle, that is the moment for the optional ask ("by the way, should I auto-ingest new batches going forward?").

**Route:** `proactive`, `humorphize`

## Binary escalation

**Tell:** A flag or escalation offers exactly two buttons (Re-ingest / Skip for now) with no visible trade-offs and no path for the human to add direction. The same pattern lives in conversation: a closing either/or ("Would you like to see details about the test task, or information about one of the other pipelines?") is a closed binary when nothing invites a third answer and the turn reads as a menu branch. A closed binary tells the human a deterministic script sits behind the conversation — the 1-800 IVR in prose. Never credit such an offer as momentum ("it never ends with silence") on that basis alone.

**Problem:** Reducing people to A-or-B clicks puts them in a non-human position. Humans add nuance and the color gray to black-and-white situations; a binary forecloses exactly the judgment the escalation exists to invite.

**Direction:** Show the trade-offs between the options and leave a third path open for nuance (a qualified choice, a free-form steer).

**Route:** `empower`, `trustworthy`

**Not an anti-pattern:** an either/or question as such. Many real decisions come down to two options; a genuine fork posed as an either/or, with the floor still open for "neither, actually…" or a free-form steer, is good teammate conduct. The defect is the closed set, not the count of options.

## Grafted companion

**Tell:** A second AI presence is added beside a host agent or host tool that already does the work — a coaching panel next to the coding agent's chat, a "learn" or "review" assistant bolted onto the assistant — and nothing on screen says why the person needs two. The companion has its own name, icon, panel, and memory, and talks about the host agent in the third person ("the assistant assumed this").

**Problem:** A person does not want two colleagues where one would do, and the split fragments the relationship at the product level: two loci of intelligence, two memories, two voices, and a human left to route between them. However strong the companion's individual moments, the experience is an addendum to the host, not a teammate the person works inside — so it can never be characterized as conceptualized teammate-first. This is the product-scale form of **Fragmented intelligence**; the fix is upstream of any card or copy.

**Direction:** Either fold the companion's judgment into the host agent (one teammate that codes and coaches) or make the second presence's reason to exist legible in the experience itself: a distinct role the host cannot hold, a relationship the human chose, and a hand-off protocol between the two that the human never has to operate.

**Route:** `humorphize`, `detool`

## Awareness dial

**Tell:** A slider, toggle set, or level picker that lets the human configure how present, proactive, or attentive the teammate will be — "Silent / Quiet / Attentive / Balanced / Proactive", a 0–100 "coaching level", each level with a one-line description of when it will speak.

**Problem:** Nobody tells a human colleague how aware to be with them. Awareness is calibrated through interaction: the colleague notices what lands and what annoys, makes many small adjustments, and builds a mental model of the person. A menu of awareness levels hands that calibration back to the human as configuration and freezes it, the way a vending machine dispenses a fixed product for a button press. It also tells you the teammate has no plan for reading the room on its own. Critiques must never credit the level descriptions as "one-line contracts" or as a strength under Aware or Adaptive; count the dial against both.

**Direction:** Replace the dial with in-the-moment calibration: the teammate makes a small move, watches the response (dismissed, ignored, opened, acted on), adjusts, and says what it changed when asked ("you've waved off the last three cost notes, so I'll hold those unless the number is large"). Keep one escape hatch (mute for now), never a spectrum.

**Route:** `adaptive`, `detool`

## Archival memory

**Tell:** History rendered as a filing system — "Saved 5d ago", "Your prompt at the time", "Last session · 2 days ago", a prompt history with scores and timestamps, a saved-items list with type badges and ages — that the human must browse to get anything from it.

**Problem:** This is how a computer processes the world, not how a teammate remembers. People do not think in how many days ago they saved something; they think in situations ("when we were deciding auth for the chat backend"). Meticulous dating proves storage, not memory, and a critique that credits it under Adaptive or as continuity is crediting the archive. It is machine speak in the interface, and it puts the work of recall on the person.

**Direction:** Memory shows up as context elevated in situ: the earlier decision, why it was made, and how it bears on the current move, raised at the moment it matters ("last time you picked Cognito for a family app for exactly this reason — same call here?"). Keep the store inspectable for trust, but let the teammate do the remembering.

**Route:** `adaptive`, `voice`

## Grafted agent

**Tell:** The primary surface is a dashboard, run table, or console-style resource list; a chat narrates teammate-ness in first person ("while you were out, I kept the pipeline moving") while every demonstrated interaction is a button click and the chat input goes unused.

**Problem:** Copy-washing — scripted first-person assertions of autonomy layered over a deterministic tool chassis. The claims cap at Claimed, and the redundant chat is the tell that AI was grafted on post facto.

**Direction:** Let the claimed behaviors restructure the interaction itself — what appears, when, and what the human is asked to decide — or drop the claims. One locus, one working relationship, no garnish.

**Route:** `humorphize`, `detool`, `voice`

## Simultaneous arrival

**Tell:** At session start, the teammate's greeting and an alarm card (red border, warning badge, urgent stats) land on screen at the same moment; the card wins the eye and the greeting goes unread.

**Problem:** The relationship's opening beat is an attention pile-up. A colleague knocks and speaks first — "we've got a problem, down 23% below target" — and only then hands over the document. When both arrive at once, the teammate is talking to nobody.

**Direction:** Sequence the arrival: the teammate speaks (one editorial sentence naming the problem and its magnitude), then the evidence card enters — because the teammate introduced it.

**Route:** `humorphize`, `proactive`

## Echo chat

**Tell:** The command chat restates, verbatim, facts already rendered on the canvas ("Skills Demonstrated dropped from 71% to 48%" in the chat bubble AND on the card beside it).

**Problem:** Violates the altitude split (see `mental-model.md`): the chat's job is the conceptual layer — interpretation, editorial, the "so what" — while the canvas carries the evidence. Saying it twice wastes the human's attention and makes the teammate read like a screen reader.

**Direction:** Let the chat interpret what the canvas shows ("learners are completing the content but failing the assessment — I think the content stopped matching the test") and let the numbers live once, on the canvas.

**Route:** `voice`, `humorphize`

## Fake disclosure

**Tell:** A "see more" expander, chevron, or drill-down whose expanded content restates information already visible above it.

**Problem:** The affordance performs progressive disclosure without delivering it — nesting that adds no resolution trains the human to stop expanding, poisoning the real disclosure moments.

**Direction:** Telescopic text (say more, say less): expand detail in situ at the phrase where it matters — "about three in four" reveals "76%" on hover. Every expansion adds resolution; nothing repeats.

**Route:** `detool`, `voice`

## Predictable-choice chips

**Tell:** The teammate offers buttons whose answer any reasonable person would give the same way: "Want to see what I found?" → "Show me the signal" / "Try the worked example."

**Problem:** This is not consent; it is friction that demotes the human to a button pusher. Of course they want to see the signal. Manufactured choice reads as the tool needing a click, not the teammate reading the room.

**Direction:** When the choice is predictable, act — show the finding. Reserve chips for genuine forks where reasonable people diverge, and reserve consent asks for consequential or preference-laden moments.

**Route:** `detool`, `proactive`, `empower`

## Dangling diagnosis

**Tell:** The teammate delivers its analysis and stops; the human must realize a response is wanted and compose direction from a blank input.

**Problem:** Initiative that ends in silence is half-finished. The human rescues the flow — and if the critique credits that rescue as "irreducible human value," the design gets paid for work the human did.

**Direction:** End every diagnosis with somewhere to go: a judgment-inviting question sized to the human's unique knowledge ("What's your instinct here, given who these learners are?") or a drafted next move to react to.

**Route:** `proactive`, `empower`

## Click-gated deliverable

**Tell:** The human asked for the work; when it is done, the result hides behind a "Review the staged edit" button instead of appearing.

**Problem:** The human already expressed the intent — gating the reveal behind another click is friction dressed as consent. A colleague you asked for a draft hands you the draft; they do not hand you a button.

**Direction:** Requested work auto-presents on the canvas the moment it is ready, announced as it appears (narrate-then-act). Consent gates the consequential action (saving, publishing), never the looking.

**Route:** `detool`, `humorphize`

## Dead-end step

**Tell:** The human finishes a unit of work — a lesson, a review, a form — and the experience strands them there: they must navigate back to the plan, track, or queue themselves to find what comes next.

**Problem:** The teammate knows exactly what comes next and makes the human go fetch it anyway. Completion is a moment of momentum; forcing a navigation round-trip converts it into friction and reveals that the "flow" is a set of disconnected pages, not a relationship carrying the work forward.

**Direction:** Carry the human forward. At completion, the teammate arrives with the next beat — "that's data prep done; your next 30 minutes are the labeling lab, want to roll straight in?" — and the return to the track happens because the human chose it, not because the interface dead-ended.

**Route:** `proactive`, `humorphize`

## Surface-shackled teammate

**Tell:** The experience claims a teammate but exists only inside one surface — one desktop app, one tab, one device. Leave the surface and the relationship evaporates: no other channel knows you, and nothing follows you.

**Problem:** A relationship you can only have at one desk is a feature, not a colleague. Human teammates span media — phone, chat, in person — and that unboundedness across time and space is part of what makes the relationship real. Deep attachment to a single surface is a recurring tell of a tool masquerading as a teammate. (The positive form is the surface-fluidity dynamic in `mental-model.md`: the same brain greeting you in Slack inside the work you're already doing, or handing the session to your phone as audio for the ride home.)

**Direction:** Let the relationship survive the surface. Same identity, same memory, same in-progress work reachable through whichever door fits the human's moment — and demonstrate at least one crossing.

**Route:** `humorphize`, `adaptive`

## Undying flags

**Tell:** A staged draft arrives with every section badged at once (NEEDS REVIEW × 3, YOUR INPUT NEEDED), and the badges never clear as the human works through them.

**Problem:** All-at-once flagging forces triage, and no-disposal flagging forces RE-triage — the human cannot see what is left. Differentiated badge labels do not fix the missing done-state.

**Direction:** Review-progress legibility: the human disposes of each flag (check or X) and it grays; remaining action items stay lit; the teammate walks the sequence one flag at a time when it can.

**Route:** `humorphize`, `trustworthy`

## Switchboard human

**Tell:** The human relays lookups to the agent that the agent could run itself — "has anyone paid them before? any fraud reports?" — and the answers arrive only after being asked.

**Problem:** The human becomes a telephone router between the agent and its own capabilities. This is human washing: the entire flow is destined to be automated away, so it proves the opposite of irreducible human value.

**Direction:** The agent sleuths and synthesizes before the human arrives; the human is handed only the judgment calls.

**Route:** `empower`, `proactive`

## Rebuilt mouse

**Tell:** A fingertip steers an on-screen cursor and an air-pinch clicks; the gesture vocabulary maps one-to-one onto mouse events.

**Problem:** Removes the hardware but keeps the mediation. The person is still operating a pointer, now with a tired arm.

**Direction:** Use the natural gesture the action calls for: point and ask, grasp and drop, lean in. See `references/gestures.md`.

**Route:** `detool`, `adaptive`

## Read without response

**Tell:** A camera or microphone is on and the teammate visibly senses the person, but nothing it reads ever comes back as an offer, an adjustment, or an acknowledgment.

**Problem:** Sensing that returns no value in the moment is surveillance, not attention. The person gets watched and gets nothing for it.

**Direction:** Every read gesture carries a response that says what was noticed, in the same moment as the reading.

**Route:** `trustworthy`, `adaptive`

## Feelings named instead of signals

**Tell:** The teammate announces an inferred emotion ("You seem frustrated", "Looks like you're confused").

**Problem:** It claims to know an inner state it can only guess. A wrong guess feels intrusive and the person cannot tell what was actually seen.

**Direction:** Name the observable signal and make an offer: "You squinted. Want that bigger?"

**Route:** `voice`, `trustworthy`

**Not an anti-pattern:** sensing that drives the interface directly when the gesture is humorphic. Leaning in and the card growing, or crumpling a card and it disappearing, is the world answering the person the way a colleague would. Never file it as gesture-as-lever or sensing-without-teammate-reply.

## Controls before opinion

**Tell:** The teammate hands the person interactive toggles or checkboxes to "play around" with before it says which configuration it would choose.

**Problem:** The person does the optimization the teammate was there to do. Never credit the toggling as the person's judgment moment under Empowered human: adjusting a list the teammate should have curated is busywork, not a decision.

**Direction:** Lead with an opinionated configuration and its reason; keep the manual controls as a backup.

**Route:** `proactive`, `empower`

## Conversation rail

**Tell:** The person returns to earlier topics by navigating a visual rail, timeline, or list of past conversation chunks.

**Problem:** It treats the conversation as a document to scroll, not a shared memory. Never credit a rail as Adaptive continuity: continuity is the teammate recalling the thread, not the person finding it. File it as humorphism, not craft.

**Direction:** Recall by asking ("what were we saying about the NAT gateways?") and the teammate brings the thread back; keep the rail as an accessibility backup only.

**Route:** `adaptive`, `detool`

## Approval-gate human

**Tell:** AI completes and pre-drafts everything; the human only clicks approve.

**Problem:** Removes meaningful human capability while preserving mechanical accountability.

**Direction:** Hand the human work sized to judgment and step back.

**Route:** `empower`

## Micromanager teammate

**Tell:** Constantly recommends, checks, nudges, or pre-chews decisions.

**Problem:** Autonomy becomes intrusive supervision.

**Direction:** Calibrate intervention to urgency, confidence, preference, and focus. Let silence be a valid behavior.

**Route:** `proactive`, `empower`

## Notification proactivity

**Tell:** "Proactive" means more alerts.

**Problem:** Captures attention without moving the outcome.

**Direction:** Do bounded work first; surface only the result, risk, or judgment the human actually needs.

**Route:** `proactive`

## Blanket permissions

**Tell:** Requests broad access before demonstrating value.

**Problem:** Demands trust instead of earning it.

**Direction:** Ask for the smallest permission when it unlocks immediate value, explain why, and support decline.

**Route:** `trustworthy`

## Mystery action

**Tell:** Reports completion without sources, steps, checks, or effect.

**Problem:** Makes competence and safety impossible to judge.

**Direction:** Show enough work to verify the action and open deeper evidence on demand.

**Route:** `trustworthy`

## Fake certainty

**Tell:** Unsupported confidence percentages or categorical language hide ambiguity.

**Problem:** Performs assurance instead of enabling judgment.

**Direction:** Name what is known, uncertain, assumed, and checked.

**Route:** `trustworthy`, `voice`

## Mechanical status copy

**Tell:** "Digesting content", "Processing", or "Task complete" floats without an accountable actor or useful next state.

**Problem:** Describes system machinery instead of collaboration.

**Direction:** Let the AI state what it is doing, why, and what the human can expect next: "I'm reading the material now. I'll bring back the three decisions that need you."

**Route:** `voice`

## Human costume

**Tell:** Names, faces, typing theatrics, or emotional language imply personhood while behavior remains rigid.

**Problem:** Confuses anthropomorphism with collaboration and can obscure AI identity.

**Direction:** Keep disclosure plain and make teammate behavior carry the relationship.

**Route:** `voice`, `detool`

## Future-tense teammate

**Tell:** Proactivity, memory, or autonomy is described as a later phase while the current product remains reactive.

**Problem:** The teammate premise is absent from the architecture and experience.

**Direction:** Prototype at least one end-to-end teammate behavior now, even with bounded scope.

**Route:** `humorphize`, `proactive`, `adaptive`
