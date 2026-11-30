# Critique

Perform a read-only experience review. Do not modify code, copy, or configuration in the target project. Write only the critique artifact under `.humorphizer/critique/`.

Critique is a peer's read of the prototype's teammate quality, cited to evidence the designer can inspect. It is not a compliance scorecard. If the output would embarrass a teammate to hand back, iterate the tone before shipping.

## Critique modes

Critique operates in one of three modes depending on evidence available:

**Mode A: Walkthrough-anchored critique** (preferred when evidence is fresh)
- Newest walkthrough artifact under `<cwd>/.humorphizer/walkthroughs/` is less than 30 minutes old AND has `manifest.mode === 'live'` (or missing, treated as live)
- Evidence includes: browser event trace, cursor telemetry, hesitations, lassos, Whisper transcript, silent affordances, screenshots
- Findings cite designer's own words at timestamps
- Best-quality critique

**Mode B: Codebase-only critique** (when no fresh walkthrough exists)
- No walkthrough, or newest walkthrough is 30+ minutes old
- Evidence comes from static source analysis of the target project
- Findings cite source-file lines only, no designer voice
- Missing evidence is explicit ("no walkthrough was captured, so I cannot cite hesitations or narration")

**Mode V: Video-anchored critique** (when newest walkthrough has `manifest.mode === 'video'`)
- The walkthrough was produced from a pre-recorded video via `/humorphizer walkthrough --video <path-or-url>`, NOT a live browser capture.
- **Evidence available in Mode V:**
  - `transcript.json` -- Whisper transcript from the video's audio track, with per-segment timestamps
  - `screenshots/NNN__frame_Ns.jpg` -- sampled frames at ~2s intervals (older artifacts may be at 5s; consult `manifest.screenshot_sampling_interval_sec`)
  - **`analysis/context.md`** -- human-English prose summary of the entire video's visual pipeline output (READ THIS FIRST; it is the map)
  - **`analysis/frames.jsonl`** -- per-frame master: `{t, jpeg_path, motion_score, top_colors, ocr_text, ocr_confidence}` for every analyzed frame
  - **`analysis/scenes.json`** -- motion events derived from pixel-diff SAD, classified as `type: 'scene' | 'transition'` with timestamps
  - **`analysis/frames.html`** -- receipt viewer (visual only, for the user to eyeball; you do not need to load it)
  - The video file itself (available for user replay only; not sent to an LLM)
- **What the pipeline gives you that transcript-alone did not:**
  - Verbatim on-screen text at every ~2s (via Tesseract.js OCR). Fake-confidence renders, mis-transcriptions, stale badges, and error toasts are now first-class citable evidence.
  - Motion peaks that mark UI state changes (form fills, page loads, modals opening, cursor moves).
  - Dominant-color palette shifts per frame (warning states, success states, focus rings).
  - Any frame's OCR can be cross-referenced against the transcript at the same timestamp to detect narration-vs-pixel disagreements (the strongest trust defect a Mode V critique can catch).
- **Behavioral signals are STRUCTURALLY still absent:** no clicks, no cursor position telemetry, no hesitations, no lassos, no DOM tree, no network requests. Motion peaks are an approximation, not clicks.
- **DO NOT scan the current working directory's source code by default.** The video and the current codebase are DECOUPLED -- the user may have recorded a demo of a completely different prototype from the one at `cwd`. Scanning `cwd` source without permission is a Trust and Notice failure.
- To include source-code evidence in a video-mode critique, the user MUST explicitly pass a project path: `/humorphizer critique --project <path-to-repo>`. If they do, treat it as walkthrough-video + source-code combined (still no behavioral signals; explicit about that).
- **Citation format (Mode V):** every P0/P1 finding MUST cite AT LEAST TWO of `{transcript_segment_at_Ns, frames/NNN__frame_Ns.jpg + OCR_text, motion_event_id, color_shift_at_Ns}`. Single-citation findings are speculation and get demoted to P2 or dropped. See Section 6 for the provenance-block schema.
- **Frame citations pair with narration:** the frame gives the visual, the transcript gives the intent. Structural (not literal) example: "At `<frame_at_Ns>` OCR reads `<verbatim on-screen text>` while at `<transcript at N-2s>` you said `<narration snippet>`; the two `<agree | disagree | are silent on each other>`."
- **Frames-read receipt line** MUST appear in the source-metadata block at the end of every Mode V critique (chat AND artifact): `[Frames read: N/M]` where N is the count of frames you actually inspected as images and M is `manifest.screenshots_captured_count`. If you cited a frame filename but did not open the JPEG as an image via your host's Read/vision tool, do NOT count it. A visible N/M signals to the user when the harness skipped vision.
- The critique output MUST also include a one-sentence banner acknowledging the mode (in the same source-metadata block): "This is a video-mode critique. Behavioral signals (clicks, hesitations, silent affordances) were not captured because the input was a video, not a live walkthrough. I have your narration, sampled frames at ~2s with OCR, motion peaks, and color palette per frame, but not the moment-to-moment interactions." Include this in the chat response AND the artifact. Metadata never leads the critique — the score does.
- Recommended next steps SHOULD include (as one of the items): a suggestion that for future critiques of THIS prototype, a live walkthrough (`/humorphizer walkthrough` without `--video`) would produce a sharper critique by capturing the missing behavioral signals.

**Mode L: Live-drive critique of a hosted prototype** (when the target is a URL with no code, no video, and no walkthrough)
- The designer hands over a hosted build (a staging URL, a standalone HTML page) and nothing else. None of A, B, or V applies: there is no walkthrough artifact, the bundle exposes no readable source, and no video exists.
- The critic drives the build itself: headless Chromium (when the host needs a sign-in, ask the user how they want to authenticate; never ask for or store a password), stepping through the scripted path and then probing off-script, dumping a screenshot, the page's visible text, and a control map (buttons, inputs, sliders with positions) at every step.
- **Evidence available in Mode L:** on-screen text verbatim, control inventory, state-over-time (dump at 1 s, 3 s, 6 s, 10 s, 24 s after an action to detect sequencing or its absence), and the results of the critic's own probes (hover, click, type, scroll, dial changes).
- **Evidence structurally absent:** designer voice, hesitations, cursor telemetry from a real user, source code. Everything is `Demonstrated` from pixels and text or `Claimed` from copy; nothing can be `Supported` by implementation.
- **Scripted-path rule:** the prefilled prompt or scripted scenario is the demo; off-script probes (typing your own message, flipping a dial and re-running) are the critic's doing. Report their results in General Notes, never as findings, unless the off-script behavior is itself the product's promise (a free-text box the design invites you to use).
- **Citation format (Mode L):** cite the step-dump filename and the verbatim on-screen text (`20-cards-t1.png`: "the assistant assumed this"). Keep the dump folder next to the critique (`.humorphizer/critique-evidence/<slug>/`) and list it in source metadata with a frames-read receipt (`N screenshots inspected as images of M captured`).
- Mode L is a stopgap the skill should grow out of: see the walkthrough command's hosted-URL path once it exists. Until then, the driver pattern above is the contract.

## 0. Choose the mode (proactive fork)

Before starting, check `<cwd>/.humorphizer/walkthroughs/` for the most recent artifact and read its `manifest.json`:

- **If the target is a hosted URL and there is no walkthrough, no video, and no reachable source:** use Mode L. Say so in the verdict's parenthetical ("judging from driving the hosted build myself; no code, no narration, no recorded walkthrough") and follow the Mode L evidence contract above.

- **If the newest walkthrough has `manifest.mode === 'video'`:** use Mode V. Do not ask. Video artifacts are always Mode V regardless of age; there is no "fresh vs stale" fork for video (they are async by design). Immediately read `<artifact>/analysis/context.md` as your first evidence step -- it is the pipeline's prose map of the entire video and it primes every downstream citation. Then read `transcript.json`, then inspect frames as images. See the video-mode section under "Critique modes" for the full evidence contract and the source-scan opt-in rule.
- **If the newest walkthrough is `manifest.mode === 'live'` (or missing) AND is < 30 minutes old:** use Mode A silently. Do not ask.
- **If the newest live walkthrough is >= 30 minutes old:** ask the designer which mode they want:
  > "I see a walkthrough from N minutes ago at `<path>`. I can critique the prototype against that walkthrough (voice + hesitations + cursor + source), or I can critique the codebase directly for humorphic patterns (source-scan only, no voice evidence). Which do you want?"
- **If no walkthrough exists at all:** offer Mode B and mention that Mode A would be richer if the designer wants to walk through first:
  > "There's no walkthrough on file for this project yet. I can critique the codebase directly for humorphic patterns, but a walkthrough would give me your voice and hesitations to cite. Want to walk through first, or should I go ahead with the source-only critique?"

Do not silently pick a mode when both A and B are available. This is the Consent + Notice foundations in action. Mode V does not fork because the mode is dictated by the artifact, not the user's freshness preference.

## 1. Ground yourself in the designer's frame

Before analyzing behavior, satisfy Align:

- Read `TEAMMATE.md` if present. If absent, note it explicitly and proceed from available evidence.
- **Mode A:** Read the newest walkthrough artifact at `<cwd>/.humorphizer/walkthroughs/`. Note the audio state: `manifest.audio.segment_count` and `manifest.audio.amplitude.silent`. These gate whether you may cite the designer's voice. Silent or missing = do not render voice quotes anywhere in the critique.
- **Mode B:** Read the target project source (UI files, state, prompts, agent config). Explicitly state "no walkthrough evidence available; findings are source-scan only" up front.

### Code source

The code path (from the `--code` or `--project` flag) is a filesystem path (`/absolute/path/to/repo`). Read files directly with your usual tools (Read, Grep).

## 2. Define the target

Resolve the named target to the smallest coherent flow. If no target is supplied:
- Prefer the target of the newest walkthrough manifest.
- Fall back to project signals from `context.mjs`.
- State the scope you chose in one line at the top of the output.

## 3. Gather evidence

Read:

- `TEAMMATE.md` and product specifications.
- The primary UI flow and state layer.
- AI-authored copy and status behavior.
- Prompts or agent configuration when directly relevant.

**Mode A adds:** trace, transcript, and screenshots in the walkthrough artifact. Run the experience when the host supports it. Exercise entry, work in progress, human steering, success, and at least one failure or revision path.

**Mode V adds:**
1. Read `analysis/context.md` FIRST -- it is a human-English prose map of the entire video's visual pipeline output (motion peaks, OCR summary, dominant palette shifts, adversarial flags). Two minutes of reading gives you the story arc.
2. Then read `transcript.json` (or the `.txt` beside it) for narration segments with timestamps.
3. Then, for each finding you are considering, open the specific `screenshots/NNN__frame_Ns.jpg` frame as an IMAGE via your host's Read/vision tool. Note what you SEE: dominant color, verbatim text, UI state, cursor position if visible. Do NOT just cite filenames without inspecting the pixels. Every P0/P1 must be backed by at least one frame you actually looked at.
3b. **Coverage floor around conversational beats:** for every new chat message, canvas state change, or motion event, read as images ALL sampled frames within ±4 seconds of it — not just one representative frame. Suggestion chips, option buttons, toasts, and coach marks live in exactly these windows and a sparse sample walks straight past them (a 12-of-43 read once missed the demo's option chips entirely, and with them the critique's most important finding). Sparse-sample only the stretches where OCR and motion both say nothing changed. **Frame budget:** the floor is a *coverage* requirement, not a personally-open-every-JPEG requirement. When the in-scope frame count exceeds ~40, satisfy the floor by delegating a pixel-only frame atlas (neutral per-frame visual transcription — verbatim on-screen text, layout, cursor, colors, frame-over-frame deltas — by describer agents with no audio access) and personally open only the frames cited in P0/P1 provenance. Report both: `[Frames read: N/M]` plus an atlas-coverage line. Attempting to open 90+ frames in one context exceeds harness limits and kills the critique run.
4. For any narration-vs-pixel disagreement candidate, cross-reference the transcript segment at time T with the `frames.jsonl` row at the same T. If OCR text and narration disagree in a way that costs trust, that is a first-class Mode V finding.
4b. **Disambiguate in-situ text growth before attributing it.** When in-scope on-screen text grows in place between frames, test which mechanism did it — a density/telescopic control, an entity-click inline expansion, or a teammate push — before folding it into any one read. Check OCR deltas for parenthetical insertions (entity expansion) vs. whole-paragraph rewrites at a new zoom level (telescopic), and check the transcript for a click or gesture cue. Mis-attributing all in-situ growth to one mechanism can invert the product's depth story and generate prescriptions for capabilities the demo already demonstrated.
5. Consult `analysis/scenes.json` for motion events: a `type: 'scene'` event marks a significant UI change (page nav, modal open, form fill completion); a `type: 'transition'` marks a smaller shift (focus change, hover, cursor move). Use these to anchor "when did X happen" claims to a real event, not a guessed timestamp.
6. Count the frames you inspected. Emit that count as `[Frames read: N/M]` in the source-metadata block at the end of your response (see Mode V citation rules under "Critique modes").

**Mode B constraints:** you have only source. Do not fabricate walkthrough evidence. If a finding would ordinarily cite a hesitation or a spoken phrase, cite the source-file line only and mark the Evidence Limits explicitly ("no walkthrough captured; behavior at runtime not verified").

Read `references/anti-patterns.md` before naming any P0.

**Social-conduct pass (mandatory when the demo puts the teammate in a room with two or more humans):** before writing anything, walk the social-conduct principles under Aware in `references/evaluation-rubric.md` one by one — turn-taking judgment, direct address, align-before-acting, situated presence, handoff continuity, reaction placement — plus lead-with-the-read under Discerning, and check each against the footage. These are the violations critiques historically miss while the loop structure looks excellent: the teammate that replies instantly to every message, talks about Sarah in third person while she is in the room, checks calendars before anyone agrees the tension deserves a session, or greets a room generically from someone's personal screen. Report violations as inline flags in the relevant dimension entry and as tactical items in Things to improve.

**Continuity and memory pass (mandatory when the demo claims between-session work or learning):** Check Adaptive (continuity of existence, persistent entity) for visible consequences of between-session work, monitoring, or opinions. First-person copy and voiceover alone cap at `Claimed`. When the teammate says it saved a rule, preference, or commitment, inspect the visible memory repository. Verify that the teammate offered to save it. A verbal acknowledgment with no inspectable store caps Trustworthy at `Credible`. The cap holds the dimension label only: for a produced single-session vision demo it never suppresses the holistic score (see the band-9 clarifier and the legible-memory scoping in `references/evaluation-rubric.md`), and a never-opened surface can never carry a score-defining finding.

## 4. Build the evidence base

For each of the eight dimensions (Invested, Aware, Discerning, Proactive, Adaptive, Trustworthy, Orchestrates attention, Empowered human) and the good-teammate gate:

- Collect EVERY counting evidence moment — a source-file line, a walkthrough event timestamp, a transcript segment. Exhaustive, not representative: the dimension walkthrough in the report (Section 10) renders all of it with timestamps, so a 2–3 sample is an incomplete report.
- Label each with exactly one of: `Demonstrated`, `Supported`, `Claimed`, `Missing`. Labels discipline your judgment and appear in the below-fold findings; the top-half dimension walkthrough carries the evidence and timestamps without label jargon.
- State what evidence proves and what it does not, in the finding, not in the walkthrough entry.
- Form a qualitative read per dimension (`Weak`, `Credible`, `Strong`) as internal judgment feeding the score, and note any shortfall to flag inline in that dimension's walkthrough entry.

Rules:

- Do not combine evidence labels on one piece of evidence. If a dimension has both a claim and a missing capability, label the cited claim `Claimed` and put the missing capability in the finding's `Evidence Limits`.
- Deterministic heuristic-only findings top out at `Supported`. `Demonstrated` requires LLM+trace+speech agreement.
- **Mode V exception:** a finding whose evidence is a frame's OCR text that AGREES with narration at the same timestamp CAN be labeled `Demonstrated` in Mode V, because two independent captures (audio + pixel) corroborate the same fact. A finding whose evidence is a frame's OCR that CONTRADICTS narration is `Demonstrated` for the disagreement itself (both signals were captured), and the finding names the contradiction as the trust defect.
- Mode V findings that cite ONLY the transcript (no frame inspection) top out at `Claimed`. Mode V findings that cite ONLY a frame (no matching narration segment) top out at `Supported`.
- The Humorphism Score is a holistic judgment informed by all eight dimensions, not their average. Do not compute it arithmetically from the evidence base.

## 5. Score the experience

Assign a single integer Humorphism Score from 0 to 10 using the scale in `references/evaluation-rubric.md` (0 = tool, 10 = novel teammate). The score line prints the integer alone (`## Humorphism Score: 9/10`) — never the scale-band label beside it.

**Before scoring, run the four frame questions.** They catch the conceptual misreads the dimension anchors let through: (1) Is the teammate the frame of the product, or an add-on to a host tool or host agent? An add-on is never "conceptualized teammate-first," and if it is a second AI beside a host agent, ask why it is separate at all (Grafted companion). (2) Does it know the person, or only the prompt? Working from the typed objective is tactical and Weak on Invested. (3) Is awareness earned in the moment, or set in a menu? A presence or proactivity dial counts against Aware and Adaptive. (4) Is memory contextual or archival? Dated lists are storage, not remembering. Write the answers into the verdict and the relevant dimension entries before crediting anything.

**Verdict paragraph:** directly under the score line, one paragraph that leads with the editorialization ("This strikes me as an experience conceptualized teammate-first" only when the teammate is the frame; otherwise name what it is: "an add-on to the product's chat with teammate moments"), carries the evidence-basis disclaimer in brief parentheses ("judging from the video alone; I had no code or live build to probe"), names in one sentence what weighed most into the score, and folds in the distance to the next band ("It's a 9 and not a 10 because it introduces no novel humorphic dynamic, although it executes the known patterns very well"). See "Critique report format" in `references/evaluation-rubric.md` for the full spec and style rules. The verdict phrase is a one-way door once shared; if unsure, ask before locking a phrase in artifacts users will share.

**Separate humorphism from general craft.** Before writing findings, sort every observation: does it affect whether the experience feels like collaborating with a good colleague (humorphism), or whether the interface is well-made (craft)? Craft observations go to a "General Craft Notes" section below the fold — never into the findings. See "Humorphism vs general craft" in `references/evaluation-rubric.md` for the dividing line and examples.

## 6. Write findings

**Findings critique the humorphic experience that was shown — never the demo's execution quality, and never what the designer chose not to show.** These scope rules are hard boundaries:

- **Demo glitches are not findings.** A feature that misfires during the walkthrough, a narration stumble, a wrong click — these go in a "General Notes" section at the very bottom of the critique (after Recommended next steps), framed as debug notes for the designer. Things go wrong in demos; a glitch does NOT cost trust in the vision and must never be written as a trust defect.
- **No counterfactuals.** Never write a finding about what was not demonstrated ("you never showed Tool mode", "always start by demoing X first"). What the designer skipped is context, not a gap. Critique only what was actually shown. For a pattern study (see the scope clarifier in `references/evaluation-rubric.md`), the same boundary governs Things to improve and What would make it higher: every improvement sharpens the studied pattern (a more natural gesture, a cleaner modality hand-off, tighter attention) and never asks for teammate behavior outside the study (pushback, inference, goal-led openings), which would turn the study into a different artifact.
- **The silent-affordance census is not finding material.** Untouched UI elements may inform your understanding of the flow, but do not report them as findings.
- **The walkthrough is the evidence; the codebase calibrates it.** Read source to sharpen judgment about what WAS shown (does the demonstrated behavior have real state behind it? is the pattern coherent?). Never use the codebase to argue something didn't happen or is missing from the walkthrough — that direction is backwards.
- **Scripted, choreographed backends are the right tool for vision prototypes.** Do not caveat findings or discount placement because behavior is staged. Staging may never appear as a finding, a what-holds-it-back bullet, or a score rationale — even hedged ("choreographed rather than exercised, though I'm not penalizing it" is still penalizing it in the reader's eyes).
- **Attached real-world research is context, never evidence.** PMF studies, usability reports, and adoption metrics describe the shipped product; the vision film portrays the North Star. Read such docs for vocabulary and intent only. Never generate a finding from the gap between the film and the study, never suggest the film "acknowledge a seam" to match measured friction, and never let a study's scores calibrate a dimension.
- **Screen-only: the evidence window opens at the first depiction of product behavior.** In Mode V, locate the timestamp where the product first ACTS — its UI appearing, or the AI itself operating through a product channel (a voice call with a customer, SMS, an ambient device) even before any UI is on screen — and state it. Depicted voice-channel conduct is first-class evidence for Collaboration, Trustworthy, and voice findings. What must not inform the judgment is framing in which the AI is not a participant: narrated scenario setup, title cards, talking-head context. **Signup, onboarding, entry and first-run surfaces are product, not framing** — they are where the teammate's first impression is formed and where form-first, blank-slate and template-shelf patterns most often live, so they are scored even when they precede the AI's first action. And whenever you exclude a segment, name the exclusion and its boundary in the verdict's scope note: an excluded surface must be a visible decision, never a silent omission, because the reader cannot otherwise tell a scoping judgment from an oversight.
- **Voiceover claims never carry a dimension.** Narration asserting proactivity, learning, or "the human's uniquely human touch" caps at `Claimed` and may not appear as evidence in either direction. Only the screen shows behavior.
- **Narration that editorializes is never a finding.** A voiceover summarizing or grading what the film already demonstrated ("proactive, adaptive, and trustworthy") is filmmaking rhetoric. Exclude it from the weighting and move on; never write a finding that the film "narrates its own thesis" or "tells rather than shows."
- **The designer's own docs never generate findings.** README/spec/roadmap content — including a "not yet built" list — is context. A finding built on the roadmap is a counterfactual with the designer's homework as its source. Source-code structure calibrates what WAS shown (`Supported` ceiling); it never upgrades a claim to `Demonstrated`.
- **On-screen data inconsistencies are demo execution, not findings.** A placeholder chip that contradicts narration, mismatched sample data, a stale label — these go in General Notes (Section 9b) only. Never file the same observation as both a P2 and a General Note.

Order P0, P1, P2 by severity. Open the findings section with a one-line severity legend in italics, so a reader who has never seen the rubric knows what the tags mean: `*Severity: P0 = relationship-breaking · P1 = teammate-defining gap · P2 = strengthening.*`

**Findings never retell the top half.** Every finding is the evidence-grade version of a Things-to-improve item, and the coach-voice story already lives up there. Below the fold, a finding is the severity tag, a title the reader can pair with its Things-to-improve lead-in, and the apparatus. No restated narrative — at most one sentence of prose, and only when the evidence needs framing the top-half item does not carry (e.g., why an absence claim is licensed). A reader who meets the same observation told three times (improvement item, finding prose, next step) stops trusting that any of the three is the real one.

For each finding, use exactly this shape:

```markdown
### [P0] <Finding title pairable with its Things-to-improve lead-in>

<optional: one sentence, only when the evidence needs framing the top half doesn't carry>

- **Evidence:** <label> (<source-file-line or walkthrough event or transcript>)
- **Confidence:** High | Medium | Low
- **Evidence Limits:** <what this finding does NOT establish>
- **Inline sketch:** <a small before/after markdown snippet showing the teammate version>
- **Next move:** <the smallest next command with a target>
```

Rules for finding titles:

- Frame titles as **relationship outcomes**, not anti-pattern labels. Prefer "AI cannot own the summarize outcome" over "Sparkle-button AI at Summarize". The anti-pattern name goes in the body.
- Never write "Route: `/humorphizer detool CandidateCard`" as an IOU line. Either the command is invokable now (state that), or you draft the inline sketch (executing the smallest reversible move), or you name the human decision needed. IOU-only lines are the compiler talking.

Rules for evidence citations:

- Cite the designer's own words when the walkthrough transcript captured them at a relevant moment ("at 02:14 you said 'this feels sparkle-buttony' while hovering Generate for 950ms").
- **If `manifest.audio.segment_count === 0` or `manifest.audio.amplitude.silent === true`: DO NOT render voice quotes anywhere.** Substitute with cursor + hesitation evidence and note in Evidence Limits that voice was not captured.

**Modality suggestions:** if a P0/P1 finding under Adaptive, Trustworthy, Orchestrates attention, Proactive, Aware, or Discerning identifies a weakness that a sensing or output channel could plausibly close, consult `modalities.md`'s doctrine table and add a suggestion framed as a category ("a gaze or dwell signal could close this gap"), never a named product, library or API. A finding that is genuinely multi-signal may carry more than one channel, or a composite (see "Composite dynamics" in `modalities.md`). This must be earned by the finding already on the page: never introduced unprompted, never a menu, never a second demerit for a missing capability. In a video critique, put the timestamp of the beat the suggestion would change next to it. Any suggestion involving a camera, microphone or face or body analysis carries the consent and privacy guardrails in `modalities.md`. Discerning and Orchestrates attention are recommend-only (no refine command exists to implement into yet); that does not change how the suggestion is written. Read the proportionality guardrail in `modalities.md` before adding one.

**Mode V provenance schema (REQUIRED for every P0/P1 in Mode V):**

Every P0 and P1 in a Mode V critique MUST include an inline provenance block that cites at least TWO of the four available signal types. Use this structure (placeholders shown; fill with real values from THIS critique's evidence, never copy the placeholder tokens literally):

```markdown
- **Provenance:**
  - Transcript: `<transcript segment at Ns>` — `"<verbatim narration snippet>"`
  - Frame: `screenshots/<NNN>__frame_<N>s.jpg` — OCR reads `"<verbatim on-screen text>"` (confidence <0.0-1.0>)
  - Motion event: `<scene | transition>` at `<Ns>` (`analysis/scenes.json` id `<event_id>`)
  - Color signal: dominant palette shift at `<Ns>` — `<observation>`
```

Rules for the provenance block:
- Minimum two rows. If you can only cite one signal, the finding is not strong enough for P0/P1; move it to P2 or drop it.
- Every frame filename in the block MUST correspond to a frame you actually inspected as an image. If you did not open the JPEG via your host's Read/vision tool, remove that citation.
- Quote OCR text verbatim from `analysis/frames.jsonl` (or your own reading of the frame). Do not paraphrase.
- Do NOT invent event ids. Only cite motion event ids that exist in `analysis/scenes.json`.
- The provenance block sits inside the finding, right after `Evidence Limits` and before `Inline sketch`.

Rules for the inline sketch:

- Show a minimal before/after. Prose fallback is fine when a DOM/code diff would be too invasive.
- The sketch is a proposal, not a code change. Do not edit the target project during critique.
- If the top P0 has an obvious fix, draft its sketch automatically (proactive default). For lower-priority findings, sketch on request.

### Note design-system-constrained findings

Many prototypes are built on a shared design system. When a finding's recommended direction likely conflicts with, or needs components that do not yet exist in, that system, say so in one line under the finding ("This direction may need design-system support") so the fix can be routed to the system's owners. Note it only when the fix plausibly lives at the component or pattern level rather than in the prototype's own code. The note never changes the finding's severity or the score. When a finding indicts a pattern the design system actively ships (streaming reasoning-step ladders, pre-staged flag stacks, fixed one-size suggestion chips), name the conflict explicitly: the finding indicts the component's design, not only this prototype's use of it. A finding that contradicts the design system and never reaches its owners leaves every future prototype inheriting the same defect.

## 7. Write the strengths block (only when it adds something)

After findings, include a short "What is already working" section — two to four bullets, each citing evidence — ONLY when it can say something the dimension walkthrough has not already said. This section exists to help the designer feel seen after a criticism-heavy read; in a low-scoring critique it is essential. In a high-scoring critique the dimension walkthrough already carries the praise, and repeating the same moments here is a third pass over the same material — it reads as padding, not warmth.

- Every bullet must add NEW information: a mechanism the walkthrough named only in passing, a pattern that cuts across dimensions, a craft-level specific worth protecting while the fixes land.
- If every candidate bullet would re-cite a moment the walkthrough already praised, omit the section entirely. A missing section is honest; a heading over recycled bullets is filler.

## 8. Write the "what I could not see" block

Explicit honesty about limits. Include:

- Walkthrough completeness: did it cover a failure path? A revision path? A multi-session return? Frame these as open questions about the experience, not as omissions the designer owes you ("multi-session behavior is an open question — the learning moments imply persistence; worth specifying how it is stored and revised" rather than "no multi-session behavior shown").
- Experience stage: if the prototype depicts an already-calibrated relationship (custom widgets, learned preferences, known delegates), suggest the designer declare whether it depicts a zero-day, 30-day, or 90-day experience — the answer changes what onboarding and trust-building need to look like. Do NOT frame this as "no cold-start / no onboarding shown."
- Speech evidence: was the mic on? Any silent stretches?
- Source coverage: what files did you read? What did you skip?
- Backend visibility: did you observe network activity or infer from copy? (Scripted backends are fine for vision prototypes — state the fact without penalty.)
- Deliberately skipped surfaces (e.g., a mode the designer toggled past) are scope, not limits. Mention them at most once, neutrally, in General Notes.

**Mode V adds these limits explicitly (list them as their own bullets):**
- No behavioral signals: no clicks, no cursor position over time, no hesitations, no lassos, no DOM tree, no network requests. Motion peaks approximate state changes but do NOT prove a user action caused them.
- Frame cadence: OCR + motion at ~2s intervals means anything shorter than 2s (a flash of a confirmation toast, a sub-second focus ring, an animation frame) may have fallen between samples. State the cadence and note that transient UI states may not be represented.
- Frames not inspected: if the video had M frames sampled and you inspected only N of them as images, name the gap. "I read N of M frames as images; the remaining M-N were referenced only via `analysis/frames.jsonl` OCR text."
- OCR failure modes: Tesseract can misread stylized fonts, low-contrast text, or icon-embedded labels. If a finding rides on OCR text, note the confidence and acknowledge OCR error as a possible explanation before naming a trust defect.
- Video-vs-code decoupling: unless the user passed `--project`, the source code at `cwd` was NOT scanned; nothing about the codebase can be claimed.

This block is what separates a teammate's read from a linter's output. Do not skip it.

## 9. Recommend the smallest two or three next commands (REQUIRED, do not omit)

Every critique output MUST end with a "Recommended next steps" section (the heading is required; the anti-redundancy rule below decides whether it holds a list or a single line). Rules:

- **1 to 3 items** when a list is warranted. Not more, not fewer if the critique surfaced anything actionable that the findings' Next moves do not already carry.
- Each item MUST cite a REAL file, symbol, or observation from THIS critique. Generic advice ("consider adding memory") is not allowed. A specific finding from this critique ("the P0 fake-detection string at `<file>:<line>`") is required.
- Each item is a concrete follow-up: a humorphizer command with a real target, a specific file to edit, a walkthrough to re-capture, or a specific code change to try.
- If this critique surfaced NO actionable next steps, say so explicitly: "Nothing critical enough to recommend as a next command. The dimension walkthrough captures what's already working." Do not invent items to fill the slot.

**Next steps add, never restate (anti-redundancy rule):** every finding already ends with its own **Next move** line, and the Things-to-improve items already name the expected fixes. A Recommended next steps item earns its slot only by contributing something neither carries:

- Sequencing across findings ("land the P1 pushback beat first — the P2 reorder rides along in the same script edit").
- A re-capture or verification step (re-run `/humorphizer critique` or `/humorphizer audit` after the edits land; for a Mode V target, the live-walkthrough suggestion from the Mode V rules).
- A follow-up that never surfaced as a finding (a stakeholder to show the film to, a doc to update).

If every candidate item would restate a finding's Next move in fresh words, do NOT write the list. Emit the section as this single line instead: "The next moves live on the findings above; nothing to add beyond them." Restating the same three fixes a third time teaches the reader to skip the section — which then buries the one time it says something new.

**When the section holds items, formatting is REQUIRED to be a Markdown numbered list, one item per line** (the no-actionable-steps sentence and the pointer line above are the only sanctioned non-list renderings). Do NOT inline the items in a paragraph like "(1) x; (2) y; (3) z". Real Markdown list rendering, with each item on its own line, so the host renders each recommendation on its own row.

Correct rendering (describe the STRUCTURE with placeholders, do not reproduce these placeholder tokens literally):

```
### Recommended next steps

1. **`<action or /humorphizer command with a real target from this review>`** - <one-line rationale citing evidence from THIS critique>
2. **`<action or /humorphizer command with a real target from this review>`** - <one-line rationale citing evidence from THIS critique>
3. **`<action or /humorphizer command with a real target from this review>`** - <one-line rationale citing evidence from THIS critique>
```

Each item on its own line. Each item begins with a number, a period, and a space. The action/command is bolded and in backticks. The rationale follows the hyphen. If a list of next steps ever renders as a single run-on paragraph, the format is wrong -- go back and re-emit as a numbered list.

The rationale must reference something concrete from the findings above (a file line, a hesitation timestamp, a spoken phrase, a named symbol). "Improve trust" is not a rationale; "the sparkle icon at `SummaryCard.tsx:47` fires no backend call" is.

**Tone:** coach voice. Warm. Peer offering a next move, not a compiler emitting warnings.

**Anti-example** (do NOT do this): copy-pasting the same three items into every critique regardless of the actual findings, writing rationales that would fit ANY prototype ("this will help you build trust"), or inlining the numbered list into a paragraph. Each critique's recommendations are unique to that critique's findings AND rendered as a real Markdown numbered list.

## 9a. Staging Notes (Mode V produced demos, optional and ungraded)

Use Staging Notes only for produced, narrated Mode V demos. Put the section after Recommended next steps and before General Notes. Add notes when the demo needs one of these changes:

- Use one customer problem as the red thread. Show the teammate's growth against that problem. Time markers alone ("day 0 / day 7 / day 30") leave the viewer untethered.
- Close on real-world impact. Show what changed for the customer or team.
- Keep narration and screen synchronized.

These notes are not findings. Do not add severity tags or change the score. Omit the section for live walkthroughs and when there is nothing worth saying.

## 9b. General Notes (demo execution — optional, last)

If the walkthrough surfaced demo-execution issues (a feature that misfired while being narrated, a wrong click, a mode toggled past at the start), collect them in a short "General Notes" section AFTER Recommended next steps. Rules:

- Frame each note as a practical debug/logistics note for the designer ("the highlight-to-explain didn't fire on two attempts at 4:35 and 5:11 — worth a debug pass before the next recorded demo").
- Never grade these notes, never attach severity tags, never phrase them as trust costs.
- Omit the section entirely when there is nothing to note. Do not invent notes to fill it.

## 9c. Anti-pattern & tool-behavior harvest (mandatory, ungraded)

Every critique compounds the corpus future critiques stand on. After General Notes, include a short "Candidate anti-patterns & tool behaviors" section:

- Any recurring tool-era behavior observed in this target that is not yet named in `references/anti-patterns.md` or the tool-behaviors catalog, phrased as a candidate pattern: a name, a one-line description, and the evidence timestamp.
- One line per existing anti-pattern that fired cleanly in this critique (confirms the catalog; helps track which patterns carry real diagnostic weight).
- These are harvest, not findings: ungraded, no severity, no score weight, and they never appear in the top half.
- When nothing new surfaced, say so in one line rather than inventing candidates.

## 10. Respond in chat FIRST (the primary output)

**The chat response IS the critique.** It stands alone. Do not treat it as a summary of a file elsewhere; treat it as the review itself.

The response is one document with two audiences (full spec and style rules: "Critique report format" in `references/evaluation-rubric.md`). The top half is for the designer: scannable, editorial, complete on its own. Everything below a `---` fold is for the fixing agent and the record: detailed, provenance-heavy, as long as it needs to be.

**Top half (for the human):**

1. **Humorphism Score** — `## Humorphism Score: N/10`, the integer alone. No scale-band label, no epithet.
2. **Verdict paragraph** — editorialization first, parenthetical evidence-basis disclaimer, what weighed most, distance to the next band folded in (see Section 5).
3. **Dimension walkthrough** — a numbered list covering all eight dimensions. Each entry: bold dimension name plus an editorialized characterization of what KIND of strength or weakness it is, then every counting evidence moment with its timestamp (exhaustive — this replaces the evidence matrix), then the shortfall and the teammate version ("Where the proactivity overreaches: … A teammate would …"). The teammate version is the load-bearing part of the entry and gets at least as much room as the credit; never let it shrink to a closing clause. No flag when nothing counts against a dimension; never manufacture balance.
4. **Things to improve** — the comprehensive tactical list. Bold lead-in naming the move, then the specific beat, timestamp, and the expected teammate version. Social-conduct violations and open questions (undemonstrated branches, unclosed loops) land here as actionable beats. When the teammate works in a physical or multi-person setting, or carries a dense review surface, include at least one sensing-or-showing improvement from `modalities.md` (speaker-differentiated listening feedback, gaze or glance as a silent note, gesture for consequential sign-off, lean-in/lean-out for density), framed as the move a human colleague would make in the same room. As many items as the evidence supports; never pad, never cut for length.

If the evidence was thin (short, silent, or absent walkthrough), say so inside the verdict paragraph's parenthetical and lower confidence accordingly — never as a section of its own.

**Bottom half (below a `---` fold, for the fixing agent):**

5. Humorphism findings ordered P0, P1, P2, opening with the one-line severity legend. Each entry is tag + pairable title + apparatus only (evidence, confidence, limits, provenance, sketch, next move) — the story already lives in the top half; never retell it (Section 6). In Mode V, each P0/P1 MUST include the provenance block from Section 6.
6. **General Craft Notes** — UX/visual/presentation observations that are not humorphism findings (see Section 5). Ungraded.
7. Strengths block — only when it adds something the dimension walkthrough does not already praise (Section 7); omit rather than re-praise.
8. "What I could not see" block: honest evidence limits (Mode V uses the expanded list from Section 8).
9. **Recommended next steps** — additive-only per Section 9: a real Markdown numbered list when the items add something, or the single pointer line when the findings' Next moves already cover it. The section is REQUIRED either way.
10. **Staging Notes:** Mode V produced demos only, when applicable. See Section 9a. Do not grade these storytelling observations.
11. **General Notes:** Include only demo-execution issues. See Section 9b. Do not grade these notes or add severity.
11b. **Anti-pattern & tool-behavior harvest:** candidate patterns and clean catalog hits, ungraded. See Section 9c.
12. **Source metadata, last:** Include the Mode V frames-read receipt (`[Frames read: N/M]`), banner sentence, mode, timestamp, evidence sources, and all frame citations. Mode V always requires these lines. Put them at the end, never in the top half. If N is much smaller than M, state the gap.

Coach voice throughout. Warm. Peer offering a next move. Style rules from "Report style" in `references/evaluation-rubric.md` apply: humorphic workplace parallels sparingly, no "humorphic experience" tautology, no contrastive-parallelism filler, plain language, bold lead-ins.

Keep the top half tight — the human should finish it in one read. The bottom half can be as long as the evidence demands.

## 11. Persist the artifact as the final action (optional but recommended)

After the chat response is complete, write a copy of the critique to disk for future comparison. Rules:

- **The critique-file write is your final action.** Emit the full chat response, perform the file-write, then print one explicit line naming the saved path: `Full critique saved to: <absolute-path>`. Call this path `CRITIQUE_PATH`; Section 11a refers to it by that name. Always print the path, because a first-time user has no other way to find the hidden `.humorphizer/` critique folder.
- **Skip the artifact write entirely if the chat response is short (a source-only Mode B critique with 0-1 findings) or if the user asked for a quick take.** File-writing is for durable reference, not ceremony. (The path line above is skipped along with the write, not printed for a write that didn't happen.)
- Path:

  ```
  <cwd>/.humorphizer/critique/<timestamp>__<target-slug>.md
  ```

- Content order in the file (same as the chat response, just persisted — score first, metadata last):

  1. Humorphism Score (integer only, no band label)
  2. Verdict paragraph (editorialization, parenthetical disclaimer, what weighed most, distance to next band)
  3. Dimension walkthrough (eight dimensions, exhaustive evidence with timestamps, inline shortfall flags)
  4. Things to improve (comprehensive, tactical, bold lead-ins)
  5. `---` fold
  6. P0 / P1 / P2 humorphism findings (severity legend first; apparatus-only entries per Section 6)
  7. General Craft Notes
  8. Strengths (only when they add beyond the dimension walkthrough — Section 7)
  9. What I could not see
  10. Recommended next steps (list or single pointer line — Section 9)
  11. Staging Notes (Mode V produced demos only, when applicable)
  12. General Notes (only when demo-execution issues exist)
  12b. Anti-pattern & tool-behavior harvest (Section 9c)
  13. Source metadata (target, timestamp, mode, frames-read receipt, evidence sources, confidence)

Use an ISO-like UTC timestamp safe for filenames. Do not overwrite an earlier critique.

**Why last:** in interactive agent harnesses (Claude Code, Kiro CLI, Codex), a file-write action in the middle of the response creates a visible halt that breaks the reveal. Ordering the file-write as the final action keeps the exciting summary flowing; the explicit saved-path line (above) keeps the write announced, even though it still comes last.

## 11a. Open the results window (direct invocation). **REQUIRED whenever Section 11's write happened.**

Unlike Section 11 (which is itself optional for short critiques), this step is NOT optional once a critique file was actually written. After the file-write and its saved-path line (Section 11), open a local results window: a small standalone HTML page (dark theme) showing the score, verdict, dimension walkthrough, and the saved artifact paths with working per-file actions (open the file in its OS-default app, copy the path, reveal in the file manager). A first-time user should never have to know `.humorphizer/` is a hidden directory.

Open it when this critique was reached by a direct `/humorphizer critique` invocation (or an equivalent direct call to this file).

**Mechanics (this is a MANDATORY tool call, not narration):**

1. Immediately after printing the `Full critique saved to: CRITIQUE_PATH` line (Section 11), invoke:
   ```bash
   node <skill-base-dir>/scripts/critique-results-window.mjs --critique-file CRITIQUE_PATH
   ```
   That is the ENTIRE step. Do not hand-author a JSON blob, do not summarize the critique into a data structure yourself — `critique-results-window.mjs` reads the just-written `.md` file directly and parses the score, verdict, dimension walkthrough, and artifact paths out of it using the fixed section order Section 11 already guarantees (score line, verdict paragraph, numbered dimension list). This removes the failure mode where the assembly step gets silently skipped as optional narration: there is no assembly step, only this one command.
2. This generates a formatted PDF alongside the `.md` if one doesn't already exist (rendered via `render-comparison-pdf.mjs`'s headless-Chromium HTML→PDF path), templates the parsed data into the fixed dark-theme HTML at `scripts/critique-results-ui.html`, serves it over a short-lived HTTP server bound to `127.0.0.1` on an ephemeral port (never `file://`, several environments block it), and opens it in its own dedicated Playwright Chromium window (not a tab in the user's default browser).
3. The server exits on its own once the Chromium window closes (or after a 10-minute idle timeout as a fallback if the window never opens); you do not need to manage its process — do not background it yourself beyond the normal shell invocation.
4. This step degrades gracefully: if Chromium fails to launch (headless CI, a remote session with no display), the script prints the URL and exits 0 rather than failing — never block or fail the critique over this.
5. **If the command errors** (parse failure, missing file), print the error and move on — never let this step block reporting the critique to the user, which has already happened by this point. Do not retry silently and do not skip printing that it failed.

## Sample output shape (illustration only, not a fixture)

```
● humorphizer(critique)
  loading walkthrough + source (28 files scanned)
  building evidence base from 121 events, 4 speech segments...

  Humorphism Score: 3/10

  This strikes me as an experience conceptualized tool-first with agent
  moments layered on (judging from your live walkthrough plus source; a
  failure path was never exercised). What weighed most: the AI generates
  on command but owns no outcome — the human drives every step and
  approves the output. It's a 3 and not a 5 because the relationship is
  prompt-review-approve throughout, although the consent handling and
  honest copy are real strengths to build on.

  1. Invested -- generic help, no owned result. Summarize produces text
     on demand (02:14) and nothing shows it knows your goals or ties
     the work to an outcome the AI is accountable for.
  2. Aware -- command-response through a panel. Every exchange
     you demonstrated started with you typing into the Ask AIME panel
     (03:40); it never reads the situation or the working surface.
  3. Discerning -- no stance anywhere. It relays and completes but
     never offers an opinion or pushes back in the session.
  4. Proactive -- fully reactive. The sparkle icon waits to be clicked
     (02:14); nothing is noticed, started, or surfaced unprompted.
  5. Adaptive -- resets every time. The 04:55 re-explanation of your
     team's format shows nothing carried over from earlier in the
     same session.
  6. Trustworthy -- honest about mechanics, the session's bright spot.
     Delete actions gate on consent (05:12, index.html:112) and the
     copy never overclaims ("here's a draft to check" at 02:31).
  7. Attention -- one panel, adequately sequenced. The panel discloses
     one response at a time (03:40); nothing competes because nothing
     else participates.
  8. Empowered human -- an approval gate. Your only moves in the
     session were prompt, review, approve (02:14, 03:40, 05:12); no
     moment called for judgment only you could supply.

  Things to improve

  - Let the AI own the summarize outcome. You wired Summarize to a
    sparkle icon with no backend call (candidates.html:47); at 02:14
    you paused 950ms and said it feels sparkle-buttony. Your instinct
    is right — a teammate would arrive with the summary already
    drafted when a candidate loads.
  - Bring the AI out of the panel. At 03:40 you said "and then I have
    to go over here to ask it" while dragging the panel open. The
    working surface is where the collaboration should live.
  - Carry context across the session. The 04:55 re-explanation is
    the moment to show memory: "same format as the Chen summary?"

  ---
  (below the fold: P0/P1/P2 findings with provenance and sketches,
  craft notes, strengths, what I could not see, recommended next
  steps, source metadata)

  Artifact: .humorphizer/critique/<timestamp>__hiring-loop.md
```

Illustrative only. Any resemblance to a specific fixture is coincidental to how the output SHAPES; the content is always driven by the actual target and walkthrough evidence.
