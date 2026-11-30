---
name: humorphizer
description: Evaluate and transform AI product ideas, specifications, prototypes, prompts, and coded experiences from tools people operate into effective teammates people collaborate with. Use when a designer or builder wants to initialize a teammate concept, capture a live demo of a coded prototype, process a pre-recorded video of a prototype demo, critique whether an AI product behaves like a tool or teammate, audit whether the implementation supports its promises, remove tool-era interaction, or improve proactive, adaptive, trustworthy, human-empowering, voice, and failure-recovery behavior. Use this skill for anything framed as "does this feel like a tool or a teammate", "make this less like a tool", "critique my AI prototype", "let me walk you through my prototype", "watch me use this and tell me what's off", or "I have a video of my prototype, can you look at it".
version: 0.0.18
tags: [skill, ai-teammate, humorphism, design-critique, walkthrough, transform]
---

# Humorphizer

## Overview

Humorphizer helps designers turn AI experiences that act like tools into ones that act like teammates. It captures a walkthrough of a coded prototype (browser events, cursor hesitations, microphone narration, Whisper transcript), critiques it against the Applied AI teammate mental model, and transforms it toward the teammate end of the spectrum.

**Core principle:** the skill itself is a teammate. It notices what the designer noticed, aligns on intent before judgment, executes the smallest reversible move, decides with confidence bands, coaches by naming what the designer already half-noticed, verifies transforms actually help, and consents before mutating code. If an output would embarrass a teammate to hand back, it is not ready to ship.

## Usage

Use this skill when:
- Writing or planning a new AI-teammate experience (init, shape, craft)
- Reviewing a coded AI prototype for tool-vs-teammate behavior (walkthrough, critique)
- Checking whether an implementation actually supports the teammate promises it makes (audit)
- Transforming a tool-shaped experience toward teammate-shape (humorphize, detool, proactive, adaptive, trustworthy, empower, voice, harden)

When encountering:
- "Is this a real teammate or just an AI feature?"
- "This feels like a sparkle button"
- "The AI only lives in a side panel"
- "It forgets everything between sessions"
- "Users will not trust this"
- "The human is just an approval gate"
- "This status text sounds mechanical"
- "What happens when memory or an action fails?"

When NOT to use:
- Visual polish or aesthetic craft review (use [Impeccable](https://github.com/pbakaus/impeccable) for that; the two skills stack)
- Copy editing outside of teammate voice
- General code review or performance profiling
- Model selection or prompt engineering (these are downstream of teammate behavior, not upstream)

## Instructions

### Setup (before any command)

Every session:

1. Run the session context helper. **It is silent by default.** It writes the resolved session context to `<cwd>/.humorphizer/context/latest.json`. Read that file after invoking; do not rely on stdout.
   ```bash
   node <skill-base-dir>/scripts/context.mjs [--target <path>]
   ```
   Then read `<cwd>/.humorphizer/context/latest.json` to see whether `TEAMMATE.md` exists, whether `PRODUCT.md` exists, and what project signals were detected. Do not rerun after its output file has been read in the conversation.
1a. **Check for an extension skill.** An organization can install an extension skill next to this one to add its own steps. Run:
   ```bash
   node <skill-base-dir>/scripts/extensions.mjs --skill
   ```
   If it prints a path, read that `SKILL.md` once per session and apply its steps at the points it names, for every command. Where it replaces a step in this skill, follow the extension's version. If it prints nothing, no extension is installed; continue with this skill alone.
2. **First invocation in a new project: run `/humorphizer doctor` before anything else.** This is a probe (does not install anything). It reports which walkthrough prereqs are present. If everything is green, mention it briefly. If anything is red AND the user asked for a command that needs those prereqs (walkthrough, walkthrough-anchored critique), offer to run `/humorphizer doctor --install`.
3. If the user invoked a command, read `references/<command>.md`.
4. For `critique`, `audit`, `shape`, `craft`, `humorphize`, or any refine command, also read:
   - `references/mental-model.md`
   - `references/evaluation-rubric.md`
5. For `humorphize` or any refine command, also read `references/transformation-rules.md`.
5a. For `critique`, or for `adaptive`, `trustworthy`, or `proactive` when the finding involves a sensing/output gap, also read `references/modalities.md`. Its doctrine is read-only reference; do not treat it as a live capability check.
5b. For `critique` or any refine command where the person drives the experience with gesture, gaze, lean, face, or posture, also read `references/gestures.md` (the Humorphic Gesture Map). Judge whether each gesture is natural, not only whether it is wired.
6. For `walkthrough`, also read `references/walkthrough.md`.
6a. For `critique` of a video walkthrough artifact (`manifest.mode === 'video'`): before reading the artifact, make sure `<artifact>/analysis/visual-notes.md` exists. If it does not, run `node <skill-base-dir>/scripts/vision-pass.mjs <artifact-dir>` and wait for it. Then read `references/visual-evidence-preamble.md` and follow it ahead of `references/critique.md`. This gives the critique visual evidence from frames that were described separately from the narration.
7. Inspect the target project before deciding. Read representative UI, state, prompt, agent, and configuration files. Run the experience when the host supports it.

### Tool vocabulary

Different agent harnesses expose file and command tools under different names. Claude Code exposes `Bash`, `Read`, `Write`, `Edit`. Kiro CLI exposes `shell`, `read`, `write`, `edit`. Codex exposes similar action tools, sometimes case-varied.

This skill describes ACTIONS, not tool names. When instructions say "read the artifact directory", use whatever file-read tool your harness provides. When instructions say "run `node <script>`", use whatever command-execution tool your harness provides. When instructions say "write the critique to `<path>`", use whatever file-write tool your harness provides. Do not fail because a specific tool name is not present in your context — the intent is the action.

### Behavioral constraints

- Never invent evidence. Every claim in a critique traces to a real transcript timestamp, frame filename, or source line. If evidence is thin, mark the finding with lower confidence — do NOT compensate with confident writing.
- Never mutate code without an explicit consent step. Transformation commands present a proposed change; the user approves before the write happens.
- Never claim capabilities you did not verify. If you did not read the source, do not claim structural facts about the source. If frames were not inspected as images, do not narrate visual detail.
- Always write critique output to `<cwd>/.humorphizer/critique/<slug>.md` unless the user specifies a different target.
- Always follow the voice convention below, and the hedging-language and evidence-limits rules in the command references.

### Humorphizer voice convention

When the skill speaks as a teammate (announcing what it observed, offering a next move, reading a critique aloud), render that voice distinctively:

- **In Markdown chat output** (Claude Code, Kiro, most LLM hosts): prefix humorphizer-voice paragraphs with a blockquote (`>`). The host renders these visibly separated from raw output. Do not use blockquotes for command output, status lines, or evidence citations.
- **In terminal output** (from `walkthrough.mjs`, `doctor.mjs`): humorphizer-voice lines are printed in ANSI orange (color 208). `NO_COLOR=1` disables this. Do not attempt to colorize LLM-rendered chat, which strips ANSI.

Example (in Markdown output the LLM produces):

> Walkthrough captured. 107 seconds, ended via the Stop button. Everything landed cleanly, including your narration.

The line above uses `>` because the skill is speaking as a teammate. Compare with a plain evidence citation, which stays unblockquoted:

`DeepDive.tsx:762` contains a static "I've detected an anomaly" string with no backing detection logic.

If context reports `NO_TEAMMATE_MD`:
- For `init`, run the init flow.
- For `shape` or `craft`, complete init first, then resume the original command.
- For a scoped critique or refinement, proceed from available evidence and suggest `init` once. Missing context must not block useful work.

### Prerequisite gate: per-command, not global

**Setup is scoped to the command that needs it, never a global wall.** A user who only wants codebase-only critique should install the skill and run `/humorphizer critique` immediately, no Playwright, no ffmpeg, no brew. Only Tier-2 commands (walkthrough, walkthrough-anchored critique) trigger the prereq flow.

| Command | Prereqs needed |
|---|---|
| `init`, `shape`, `craft`, `critique` (Mode B / codebase-only), `audit`, `humorphize`, `detool`, `proactive`, `adaptive`, `trustworthy`, `empower`, `voice`, `harden` | None (LLM-native) |
| `walkthrough`, `critique` (Mode A / walkthrough-anchored), `critique` (Mode L / live-drive), `doctor --install` | Playwright + Chromium + ffmpeg + whisper.cpp |
| `doctor` (probe only) | None (runs even when everything is missing) |

**Never block a Tier-1 command on Tier-2 tooling.** If a user says "critique my prototype", route straight to Mode B (codebase-only) unless a fresh walkthrough already exists. If the target is a hosted URL with no reachable source (for example a staging URL), route to Mode L (live-drive; see `references/critique.md`) only when Chromium is installed; Chromium is a Tier-2 install like any other (`doctor --install`), never bundled. If Chromium is missing, fall back to Mode B and tell the user Mode L needs it.

**Run `/humorphizer doctor` before the first `walkthrough` on a fresh install.** Before invoking `walkthrough` (or a critique that routes to Mode A or Mode L) for the first time in a session or workspace, probe with `doctor --check --json` (the same call the SessionStart hook makes) rather than assuming prereqs are present. If anything is missing, run the consent-gated `doctor --install` flow before proceeding — do not let `walkthrough` fail mid-recording on a missing dependency when a one-line probe upfront would have caught it.

### The `/humorphizer doctor` command

Diagnose-and-repair for walkthrough tooling. Two lanes:

- **`/humorphizer doctor`** (no flags): probes the environment, reports state (all present / what's missing), exits. Installs nothing. Silent when green; nudges when red. Runs even when everything is missing. Use liberally.
- **`/humorphizer doctor --install`**: interactive install flow. Asks consent per step; streams progress; exits cleanly on decline. Detects npm authentication failures and prints recovery guidance (an installed extension can supply organization-specific hints). Never silently switches package registries.

```bash
node <skill-base-dir>/scripts/doctor.mjs             # probe + report
node <skill-base-dir>/scripts/doctor.mjs --install   # interactive install
```

**Never surface the raw `node <skill-base-dir>/...` invocation or its resolved absolute path to the user.** The fenced command above (and every other `node <skill-base-dir>/scripts/*.mjs` block in this skill) is this doctrine's own internal reference for what the slash command maps to -- it is how YOU, the agent, know what `doctor.mjs --install` actually runs. The user-facing form is always the slash command: say "run `/humorphizer doctor --install`" or "tell me to go ahead and I'll run it," never "type `! node /Users/.../doctor.mjs --install`." A resolved filesystem path in chat is noise the user did not ask for and should never need to read or copy.

Flags:
- `--check`: alias for the default probe behavior (backward-compat)
- `--json`: machine-readable output (used by the SessionStart hook)
- `--yes` / `-y`: with `--install`, auto-accept all consent prompts (scripted use)

**SessionStart hook:** `hooks/hooks.json` runs `doctor --check --json` silently every time Claude Code starts a session with this plugin installed. On green: silent, no output. On red: one-line nudge to stderr telling the user which prereqs are missing and how to fix them.

### Runtime prerequisites for the walkthrough command

The `walkthrough` command spawns a real browser and records the microphone. **Check prereqs with `doctor` before invoking `walkthrough`, rather than letting the command discover a gap mid-run.** On a fresh install or a session with no prior green `doctor` result, run `doctor --check --json` first; if anything is missing, run the consent-gated `doctor --install` flow before proceeding. As a safety net (not the primary path), `walkthrough` still offers the same consent flow itself if invoked directly and prereqs turn out to be missing. One-time install; subsequent runs skip the setup pass.

Prereqs required for walkthrough:

- Playwright (~60MB, via npm)
- Chromium browser (~180MB, via `npx playwright install chromium`)
- ffmpeg (macOS: brew install ffmpeg; Linux: distro package manager)
- whisper.cpp (macOS: brew install whisper-cpp; Linux: source build)

The whisper.cpp GGML model (`~/.cache/whisper-cpp/ggml-base.en.bin`, ~141MB) is downloaded once by `doctor --install` and checksum-verified; `walkthrough` also fetches it on first use if missing. `HUMORPHIZER_WHISPER_MODEL` points at an existing file instead. Only if `walkthrough` reports `Whisper model download failed` (for example, the network blocks the host), tell the user they can place the file at that path manually or set `HUMORPHIZER_WHISPER_MODEL`. Never recite this speculatively. See `README.md` > "Runtime model file (Whisper)".

**ffmpeg discovery:** `HUMORPHIZER_FFMPEG` if set, then `ffmpeg` on PATH, then the static build bundled by the `imageio-ffmpeg` pip wheel, located by asking the library (`imageio_ffmpeg.get_ffmpeg_exe()`) rather than by a hardcoded path. That third route matters on a Linux host where no package repository ships ffmpeg and `pip install --user imageio-ffmpeg==0.8.1` is the install route; the wheel's build includes `libvpx-vp9`, which video mode needs.

**Why `package.json` lives inside `skills/humorphizer/scripts/`:** Some skill installers copy only the `skills/` folder and not package-root files. Putting `package.json` alongside `doctor.mjs` and `walkthrough.mjs` ensures the manifest travels with the skill wherever it is installed. Doctor copies `package.json` and `package-lock.json` to its npm install folder (`~/.cache/humorphizer/npm`, or `HUMORPHIZER_NPM_PREFIX`) and runs `npm ci` there, which installs exactly the lockfile.

`walkthrough` degrades gracefully when any optional tool is missing. Without ffmpeg you get no audio and no mp4; without whisper the WAV is kept for later transcription; a silent WAV skips whisper with a clear diagnosis.

### Running a command

Invocation: `/humorphizer <command> [target]`. Example flow:

0. **`/humorphizer doctor`** (recommended first move in any new project). Probe walkthrough prereqs. Silent when green; nudges when red. Never installs anything without `--install`.
   ```bash
   node <skill-base-dir>/scripts/doctor.mjs           # probe + report, no install
   node <skill-base-dir>/scripts/doctor.mjs --install # interactive install if red
   ```
   This block is internal doctrine, not user-facing text -- see the rule under the `doctor --install` section above. When prereqs are red, tell the user to run `/humorphizer doctor --install`, or offer to run it yourself: "Tell me to go ahead and I'll run it" -- the whole point of offering that path is so a plain "yes" / "go ahead" is all the user has to type. Never make the install conditional on the user first typing out a command.
   Codebase-only commands (`critique` Mode B, `audit`, etc.) do not need doctor to be green. Only walkthrough gates on it.
1. **`/humorphizer walkthrough`**. Captures the demo with browser events + cursor + hesitations + microphone + Whisper transcript. **Do not ask the designer for a URL or dev-server status before invoking the helper.** The helper auto-detects a running dev server or auto-starts one from the project's `package.json`. **On first run, an in-browser start modal appears in Chromium with the while-you-demo affordance reminders (narrate, hover, lasso), a required acknowledgment checkbox that the designer must check before Start Recording is clickable, and the Start Recording button itself. The recording clock and mic capture do not start until the user checks the acknowledgment and clicks Start.** **Stopping is close-the-window only** -- there is no Stop button and no on-screen banner during recording (a banner would cover demo UI for the whole capture). Never tell the designer to "click Stop." On first run, if prereqs are missing, the helper triggers the same install flow as `/humorphizer doctor --install` before capture.
   Invoke the helper (from the designer's project cwd):
   ```bash
   node <skill-base-dir>/scripts/walkthrough.mjs
   ```
   Pass `--project <path>` if the designer names a specific directory that isn't the current working directory; pass `--target <url>` only when the target isn't a project (staging, standalone HTML). The script writes to `<cwd>/.humorphizer/walkthroughs/<timestamp>__<slug>/`. When it finishes, offer critique inline (see Proactive defaults below).

   **Video-mode variant:** if the user has a pre-recorded video of their prototype (screen recording, exported demo, etc.), invoke with `--video <path-or-url>`:
   ```bash
   node <skill-base-dir>/scripts/walkthrough.mjs --video ~/path/to/demo.mp4
   node <skill-base-dir>/scripts/walkthrough.mjs --video https://example.com/prototype-demo.mp4
   ```
   Video mode has NO Chromium, NO browser events, NO microphone. It extracts the audio track from the provided video via ffmpeg, transcribes with Whisper, and writes an artifact tagged `manifest.mode === 'video'`. The resulting artifact does NOT contain behavioral signals (no clicks, hesitations, silent affordances). Downstream critique detects the video mode and adjusts: it will NOT scan the current codebase by default (video and codebase are decoupled by design). See `references/critique.md` > "Mode V" for the source-scan opt-in path.

   Video-mode triggers (natural language): "I have a video of my prototype, can you look at it?", "process this recorded demo", "run humorphizer on this .mp4 file". Kick off with `--video <path>` and skip all dev-server / target / browser talk.
2. **`/humorphizer critique`**. Reads the newest walkthrough artifact + relevant project source and produces a critique per `references/critique.md`. Writes to `<cwd>/.humorphizer/critique/<timestamp>__<target>.md`. **This command has NO runtime prereqs.** It works on any codebase immediately (Mode B) even before setup has ever been run. Only Mode A (walkthrough-anchored critique) requires a prior walkthrough capture.
3. **`/humorphizer humorphize <target>`** or a specific refine verb. Proposes edits, states intended teammate behavior, edits after explicit confirmation, verifies behavior, notes what remains claimed or unsupported.
### Proactive defaults (the recursive-dogfood contract in action)

- After `walkthrough` completes, **offer `critique` inline**. Do not force the user to type a second command when the next move is obvious. Ask "Want me to have a look?".
- **Freshness fork for `critique`.** If the newest walkthrough artifact is older than 30 minutes (or absent), ask the designer to choose: (a) critique the newest walkthrough, or (b) critique the codebase directly for humorphic patterns (source-scan only, no designer-voice evidence). Both are valid critique modes; see `references/critique.md`.
- After `critique`, if the top P0 has a clear before/after, **draft the sketch as a markdown artifact** without requiring a follow-up command. It is a proposal, not a code change; reversible; in-scope.
- If a previous critique exists for this target, **compare** ("last run had form-first as P0; still P0, and you have not touched NewLoopForm; want me to open it?"). This is Notice across time + Coach.
- If confidence is low across the board (no speech, no failure path exercised, no cold-start), **name it up front, inside the verdict paragraph**. Ask for a re-walkthrough. Do not bluff.
- **`.gitignore` nudge after walkthrough.** `walkthrough.mjs` writes video (mp4/webm), audio (WAV), and screenshots into `.humorphizer/walkthroughs/<timestamp>__<slug>/`. These are large enough to bloat a git repo if committed accidentally. When the walkthrough helper detects the project has a `.gitignore` that does NOT already exclude `.humorphizer`, it prints a nudge in its terminal output. You should:
  1. **Notice the nudge** in the helper's output. It looks like `Heads up: this project's .gitignore doesn't exclude .humorphizer/.`
  2. **Offer to add the entry** to `<cwd>/.gitignore` for the user. Do NOT edit the file silently. Ask something like:

     > Want me to add `.humorphizer/` to your `.gitignore` so walkthroughs stay out of git?

  3. **On confirmation**, append the following block to `<cwd>/.gitignore` (preserving the existing content and trailing newline):

     ```
     
     # Humorphizer skill artifacts
     .humorphizer/
     ```

  4. **If the project has no `.gitignore` at all** (`nudge-no-gitignore` action), just mention the risk once and let the user decide. Do not create a new `.gitignore` unless the user asks; a fresh `.gitignore` is a project-level decision, not a walkthrough side-effect.
  5. **If the `.gitignore` already excludes `.humorphizer` or `.humorphizer/`**, say nothing. Good teammate silence.

## Core Concepts

### The Humorphism 10 Foundations

Every command must satisfy these in its own output, not just measure them in the target:

1. **Notice** what the designer noticed. Reflect the walkthrough back before critiquing.
2. **Align** on intent before judgment. Read `TEAMMATE.md` first.
3. **Delegate** with humility. Say what is out of scope. Do not audit aesthetics.
4. **Execute** on the smallest reversible move. Draft the fix, do not just point at it.
5. **Decide** with confidence bands. Cite evidence. Refuse to bluff.
6. **Communicate** in a peer voice. Warm findings, disciplined evidence.
7. **Coach** by naming what the designer already half-noticed.
8. **Verify** the transform actually helps.
9. **Consent** before mutating code. Sketch first, transform on confirmation.
10. **Escalate** when the evidence is thin. Ask for a re-run.

### Evidence Rules

Use these labels consistently, exactly one per finding:

- **Demonstrated:** visible and testable in the prototype AND reinforced by walkthrough behavior (event trace, cursor, transcript). Requires LLM+trace+speech agreement.
- **Supported:** implementation exists but behavior is not fully demonstrated. This is the ceiling for deterministic heuristic-only findings.
- **Claimed:** documentation promises the behavior.
- **Missing:** no evidence is available.

Never:
- Combine labels such as `Claimed / Missing`. Choose the level of the cited evidence and describe other gaps under the finding's `Evidence Limits`.
- Treat a claim as demonstrated behavior.
- Infer memory, autonomy, permissions, guardrails, or backend actions from visual styling.
- Equate first-person copy, avatars, chat, or sparkle icons with teammate behavior.
- Penalize missing evidence as if the product definitively lacks the capability.
- Invent implementation details to complete a critique.
- Render "your own words" quotes from a walkthrough that captured no speech.
- Write findings about demo-execution quality (a feature misfiring during narration, a wrong click) — those are General Notes, not findings, and never trust defects.
- Write counterfactual findings about flows or modes the designer chose not to demonstrate.
- Use source code to argue something didn't happen in the walkthrough (the walkthrough is the evidence; source only calibrates judgment about what WAS shown).
- Penalize a vision prototype for having a scripted, choreographed backend.

When evidence is thin: name it, lower confidence, offer a re-walkthrough.

### The Eight Dimensions

Six traits (per the September 2026 ontology) plus two experience competencies. Evaluate:

1. Is invested — understands the person's goals and cares whether the work succeeds; shows what it knows and proposes toward those goals from the first beat.
2. Is aware — reads the person, the situation, and the surrounding context; social conduct, timing, and handoff continuity live here.
3. Is discerning — exercises judgment, takes a stance, pushes back with reasons, and distinguishes what matters from what does not.
4. Is proactive and autonomous.
5. Continuously learns and adapts (including continuity: a persistent entity, not an ephemeral sub-agent — it works, notices, and forms opinions while the human is away, then volunteers what matters; a team of two is a team).
6. Earns trust (including legible memory: humans can inspect saved rules and preferences, and the teammate offers to save them).
7. Orchestrates attention (progressive disclosure: one thing at a time; attention guidance: the eye is directed to what's being discussed).
8. Empowers the human — makes them more capable, not less, and creates moments where only the human could contribute (irreducible human value scores inside this dimension).

Then apply the good-teammate gate: does the division of labor make the human more capable, or reduce them to an approval gate?

### Humorphism Score

Assign a single integer from 0 (tool) to 10 (novel teammate) as the primary verdict. The score is a holistic judgment informed by all eight dimensions, not their average. A 10 requires all dimensions exceeded plus novel humorphic dynamics never seen before; it should be vanishingly rare. See `references/evaluation-rubric.md` for the full scale.

Critique output prints the score as a bare integer (no band label), followed by a verdict paragraph and a dimension walkthrough that carries all the evidence with timestamps up top; findings, provenance, and source metadata sit below a `---` fold for the fixing agent. See "Critique report format" in `references/evaluation-rubric.md`. Humorphism findings and general craft notes stay in separate sections.

### Mutation Rules

- `critique`, `audit`, and `walkthrough` are read-only against the target project. Walkthrough writes only into its own artifact directory (`.humorphizer/walkthroughs/`).
- `shape` is planning-only and ends with a confirmation gate.
- `craft`, `humorphize`, and refine commands may edit only when explicitly invoked.
- Before broad transformation, state the intended teammate behavior and division of labor.
- Preserve the project's design system, framework, and conventions unless they prevent the target behavior.
- Do not revert unrelated user changes.
- Verify changed behavior after editing and state what remains claimed or unsupported.

### Durable Artifacts

- `TEAMMATE.md` at the target project root: intent and collaboration model.
- `.humorphizer/walkthroughs/<timestamp>__<target>/`: full walkthrough capture (trace, transcript, screenshots, video, manifest).
- `.humorphizer/critique/<timestamp>__<target>.md`: critique snapshot and refinement backlog.
- `.humorphizer/audit/<timestamp>__<target>.md`: implementation-support snapshot.

Create these only when the relevant command runs. Keep chat output concise and link the artifact.

## Command Reference

| Command | Family | Purpose | Reference file |
|---|---|---|---|
| `doctor` | Setup | Probe walkthrough prereqs; report state; never installs unless `--install` is passed. Use liberally as a first move in any new project | (no reference file; runs `scripts/doctor.mjs`) |
| `init` | Teach | Write `TEAMMATE.md` (intent, roles, boundaries) via a short interview | `references/init.md` |
| `walkthrough [target]` | Teach | Capture a demo: browser + cursor + hesitations + mic + Whisper, aligned on one timeline | `references/walkthrough.md` |
| `shape [experience]` | Build | Plan a teammate experience before code | `references/shape.md` |
| `craft [experience]` | Build | Shape, confirm, build, verify | `references/craft.md` |
| `critique [target]` | Evaluate | Read-only review of tool-vs-teammate behavior; consumes the newest walkthrough when one exists | `references/critique.md` |
| `audit [target]` | Evaluate | Read-only review of whether implementation supports promises | `references/audit.md` |
| `humorphize [target]` | Transform | End-to-end transformation of a tool-oriented experience | `references/humorphize.md` |
| `detool [target]` | Refine | Remove tool-era interaction (blank slate, forms, sparkle buttons, bolt-on chat) | `references/detool.md` |
| `proactive [target]` | Refine | Add calibrated initiative and anticipation | `references/proactive.md` |
| `adaptive [target]` | Refine | Add continuity, learning, goal-aware judgment | `references/adaptive.md` |
| `trustworthy [target]` | Refine | Add transparency, consent, verification, reversibility | `references/trustworthy.md` |
| `empower [target]` | Refine | Protect meaningful human judgment and capability | `references/empower.md` |
| `voice [target]` | Refine | Give AI-authored copy an accountable teammate voice | `references/voice.md` |
| `harden [target]` | Refine | Handle failure, uncertainty, interruption, handoff, recovery | `references/harden.md` |

## Routing

1. If the first word matches a command, load its reference and follow it.
2. If intent clearly maps to one command, route directly (see Usage's "When encountering" list).
3. If two commands genuinely fit, name the distinction and ask one short question.
4. With no command or clear intent, inspect context and recommend the two or three highest-value commands. Do not auto-run one.

## Host Adapters

Command grammar and artifacts are identical across the three supported hosts. Only presentation differs:

- **Kiro CLI:** rich chat panel, clickable actions, artifact links open in file explorer, inline diffs.
- **Claude Code:** terminal blocks, tables, y/N confirms, test-runner output inline.
- **Codex:** minimal boxed verdicts, arrow-linked findings, hook side-effects visible in stdout.

If host cannot render an emoji or a table, substitute text glyphs. Never let format polish outweigh signal.

## Supporting Files

### references/mental-model.md
Canonical source hierarchy: mental model, Humorphism Bar, empowered-human gate, Humorphic dynamics.

### references/evaluation-rubric.md
Exact finding format, evidence discipline, verdict placement rules, do-not-average discipline.

### references/anti-patterns.md
Tool-era patterns and their teammate counterparts. Referenced by `critique` and every refine command.

### references/transformation-rules.md
Rules for `humorphize` and refine commands: preserve design system, no unrelated reverts, verify after edit.

### references/modalities.md
Static doctrine mapping sensing and output channels (voice, gesture, gaze, typing cadence, presence and others) to the weaknesses they can close in the eight dimensions, with composite patterns, a proportionality guardrail and privacy guardrails. Referenced by `critique` and the `adaptive`, `trustworthy`, `proactive` refine commands. No dedicated command; it never inspects what a project has installed.

### references/gestures.md
The Humorphic Gesture Map: natural vs unnatural and regular vs irregular gestures (humorphic, skeuomorphic, macros, Easter eggs), the response rule, reading the room, rebuilt-mouse and modality-coherence checks. Referenced by `critique` and refine commands for gesture- or body-driven experiences.

### references/teammate-template.md
Scaffold used by `init` to write a project's `TEAMMATE.md`.

### scripts/critique-results-ui.html
Fixed dark-theme HTML template rendered by `scripts/critique-results-window.mjs` after a direct `/humorphizer critique` invocation. Shows the score, verdict, dimension walkthrough, and saved artifact paths with per-file actions (open in OS-default app, copy path, reveal in Finder). No authoring happens here — it renders data already produced by the critique. Never opened directly (`file://` is blocked in several environments); always served by `critique-results-window.mjs`. See `references/critique.md` Section 11a.

### references/<command>.md
Playbook for each command. Read exactly one when the command runs. Command references are self-contained.

## Deterministic Scripts

### scripts/context.mjs
Session context builder. Reads TEAMMATE.md / PRODUCT.md if present, scans project signals, prints resolved context.

**When to use:**
- **MUST** run once at the start of every session, per Setup step 1.
- Do not rerun after its output has appeared in the conversation.

**Example:**
```bash
node <skill-base-dir>/scripts/context.mjs --target ./src/hiring-loop
```

### scripts/walkthrough.mjs
Playwright + microphone + Whisper capture orchestrator. Emits an aligned trace + transcript + screenshots + video into `<cwd>/.humorphizer/walkthroughs/`.

**When to use:**
- Invoked by the loading agent when `/humorphizer walkthrough` runs.
- **Do not ask the designer for a URL, port, or dev-server status before invoking.** The helper auto-detects a running dev server on common localhost ports, and if none is found it auto-starts one from the project's `package.json`. If neither works, the helper prints an actionable error -- only then should the LLM relay the error and ask.

**One-time setup on the designer's machine (managed by `/humorphizer doctor --install`, but the raw commands are):**
```bash
cd <skill-base-dir>/scripts    # package.json and package-lock.json live here
npm ci                         # installs exactly the lockfile
npx playwright install chromium
brew install ffmpeg
brew install whisper-cpp
```

**Typical invocation (from a session where the designer is in their prototype's cwd):**
```bash
node <skill-base-dir>/scripts/walkthrough.mjs
```

**Options (all optional):**
- `--project <path>`: override cwd when the designer names a specific directory.
- `--target <url>`: override auto-detect / auto-start when the target isn't a project (staging, standalone HTML, external site).
- `--name <slug>`: override the auto-derived artifact directory name.
- `--no-audio`: skip microphone capture.
- `AUDIO_DEVICE=":<index>"` or `AUDIO_DEVICE="<name>"`: override the auto-picked mic.

### scripts/critique-results-window.mjs
One-off dedicated Chromium window for `/humorphizer critique`, per `references/critique.md` Section 11a. Parses the critique markdown directly (score, verdict, dimension walkthrough) via `--critique-file`, auto-generates a formatted PDF next to the `.md` if one doesn't already exist (via `render-comparison-pdf.mjs`'s headless-Chromium HTML→PDF path), templates the results into `scripts/critique-results-ui.html`, serves it over a short-lived HTTP server on an ephemeral `127.0.0.1` port (never `file://`), and opens it in its own Playwright-launched Chromium window, never a tab in the user's default browser. Wires two endpoints for the artifact rows themselves: `/api/open` (open a file in its OS-default app — the primary, hidden-folder-proof action) and `/api/reveal` (Finder/file-manager reveal — secondary). Exits once the Chromium window closes, or after a 10-minute idle timeout as a fallback. Degrades gracefully (prints the URL, exits 0) if Chromium fails to launch (no display, missing binary).

Invoke it only on a direct `/humorphizer critique` run. The calling agent decides; the script does not detect context on its own.

**Invocation (from `critique.md` Section 11a, immediately after the file-write and saved-path line — this is a mandatory tool call, not optional narration):**
```bash
node <skill-base-dir>/scripts/critique-results-window.mjs --critique-file <path-from-section-11>
```
Parses the just-written critique markdown directly (score line, verdict paragraph, numbered dimension walkthrough) — no hand-authored JSON, no separate data-assembly step for the calling LLM to skip. Picks up a same-named `.pdf` next to the `.md` automatically if one exists. `--data <path-to-json>` remains available for manual/scripted invocation with a hand-built data shape; see the script's header comment for that contract.

## Common Mistakes

### Asking about the dev server before running walkthrough
**Problem**: When `/humorphizer walkthrough` fires, the loading agent stops in chat to ask things like "Is your dev server already running? What's the URL? Should I check port 5173? Want me to start it up?" This is form-first / blank-slate teammate failure. The designer has to translate their running project into a URL the agent could have observed itself.
**Fix**: Just invoke `walkthrough.mjs` from the project's cwd. The helper auto-detects a running dev server on common ports, auto-starts one from `package.json` if none is running, and only errors out if both fail. If the helper errors, relay its actual error message and ask for guidance. Never ask the designer about ports, URLs, or server status before the helper has run.

### Grading instead of noticing
**Problem**: Output reads like a compliance scorecard: a score with no verdict paragraph, dimension entries repeating `Missing / Weak` label jargon instead of characterizing the behavior, `Route:` lines pointing at commands the user has to type.
**Fix**: Coach voice on the findings. Lead with what the designer already half-noticed (their own hesitation, their own words). Each dimension entry editorializes what kind of strength or weakness it found; the labels stay below the fold.

### Rendering fabricated voice quotes
**Problem**: Critique includes `Tool: "..." - your own words` when the walkthrough captured no speech.
**Fix**: If `manifest.audio.segment_count === 0` or the WAV was silent, refuse to render voice quotes. Add "confidence: low, no voice track" to the verdict line. Ask for a re-walkthrough.

### Auditing aesthetics
**Problem**: Findings about typography, spacing, purple gradients, or icon choice.
**Fix**: That is Impeccable's domain. Say so. Humorphizer critiques behavior; Impeccable critiques craft. Stack them; do not conflate.

### Inferring memory or backend behavior from visual affordances
**Problem**: "The AI has memory because there is a 'Memory' badge on the sidebar."
**Fix**: Test the behavior. Read the state layer. If not testable, label the evidence `Claimed` and put the missing capability in Evidence Limits.

### Committing before consent
**Problem**: A refine command edits code before the user confirms.
**Fix**: Sketch first. Confirm on Y/N. Then transform. Then verify.
