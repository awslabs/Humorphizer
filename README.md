# Humorphizer

> A portable Kiro / Claude Code / Codex skill that helps designers turn AI experiences that act like tools into ones that act like teammates.

Humorphizer captures a walkthrough of a coded AI prototype (browser events, cursor hesitations, voice narration) while the designer demos it, then produces an evidence-backed critique of whether the prototype functions as a **teammate** or a **tool** on the Humorphism teammate mental model. Then it can transform the prototype toward the teammate end of the spectrum, one command at a time.

The skill itself is a teammate. It notices, aligns, coaches, verifies, and stays honest about what it did and did not see.

> [!NOTE]
> Humorphizer is a design tool for prototypes. This content is not for production use without further security testing.

## Install

Install with the [`skills` CLI](https://github.com/vercel-labs/skills). It needs Node.js 22.20 or later. You don't need to clone this repository.

```bash
npx skills add awslabs/Humorphizer -g
```

The CLI finds the harnesses on your machine and asks which ones to install for. `-g` installs for your user, so the skill works in every project. Leave it out to install into the current project only.

| Harness | `--agent` name | Global folder | Project folder |
|---|---|---|---|
| Claude Code | `claude-code` | `~/.claude/skills/humorphizer/` | `.claude/skills/humorphizer/` |
| Kiro CLI | `kiro-cli` | `~/.kiro/skills/humorphizer/` | `.kiro/skills/humorphizer/` |
| Codex | `codex` | `~/.agents/skills/humorphizer/` | `.agents/skills/humorphizer/` |

To skip the prompts, name the harnesses yourself:

```bash
npx skills add awslabs/Humorphizer -g --skill humorphizer -a claude-code -a kiro-cli -a codex -y
```

When you pick more than one harness, the CLI keeps one copy in the `.agents/skills/` folder and links the other harness folders to it. Add `--copy` to get a separate copy per harness.

| Task | Command |
|---|---|
| Update | `npx skills update humorphizer` |
| Remove | `npx skills remove humorphizer` |

The `skills` CLI sends install telemetry by default. Set `DISABLE_TELEMETRY=1` to turn it off. Humorphizer itself sends no usage data.

### Manual install

Humorphizer is one skill folder: `skills/humorphizer/`. To install without Node, copy it into a folder from the table above:

```bash
git clone https://github.com/awslabs/Humorphizer
cp -r Humorphizer/skills/humorphizer ~/.claude/skills/
```

To update, pull the repository again and copy the folder again. The copy overwrites in place.

### After you install: run `/humorphizer doctor` first

Before anything else, run:

```
/humorphizer doctor
```

Doctor probes the seven runtime prerequisites the skill needs and reports what's installed vs missing. Green across the board means you're clear to walkthrough. If anything is missing:

```
/humorphizer doctor --install
```

Asks consent per step, streams progress. Installs the exact set the probe flagged as missing -- nothing more.

The seven checks:

- npm dependencies (Playwright + Tesseract.js, ~90MB)
- Chromium browser (~180MB)
- ffmpeg (mic capture + video transcode)
- ffmpeg libvpx-vp9 encoder (required for `--video` mode)
- whisper.cpp (local speech-to-text)
- Tesseract.js OCR runtime (required for `--video` mode)
- Tesseract English language model (vendored, ~2MB, no download)

On macOS the install flow uses Homebrew for ffmpeg + whisper.cpp; on Linux the flow prints exact package-manager commands and pauses (auto-install would need sudo). The Tesseract language model is vendored inside the skill under `skills/humorphizer/scripts/vendor/tesseract/lang/` -- no third-party fetch at runtime.

The first `/humorphizer walkthrough` invocation also auto-triggers the same install flow if prereqs are missing. Nothing is installed without consent.

### Runtime model file (Whisper)

Transcription needs a whisper.cpp GGML model file. `doctor --install` (or the first walkthrough) downloads `ggml-base.en.bin` (~141MB) once to:

```
~/.cache/whisper-cpp/ggml-base.en.bin
```

The model file is checked against a pinned SHA-256 every time it's used. A cached file that fails the check is downloaded again. To use a model you already have, set the `HUMORPHIZER_WHISPER_MODEL` environment variable to its absolute path. Only the unmodified whisper.cpp files `ggml-base.en.bin`, `ggml-tiny.en.bin` and `ggml-small.en.bin` are accepted, also checked by SHA-256. `base.en` is the recommended balance of size and quality.

Transcription uses whisper.cpp (`whisper-cli`) only. The Python `openai-whisper` tool isn't used.

### Privacy

Humorphizer sends no usage data, and it has no server of its own.

**Processed on your machine.** Screen recording, microphone audio, transcription (whisper.cpp), OCR (Tesseract.js), motion and color analysis all run locally. Their results are saved under `.humorphizer/` in your project, plus a cache in `~/.cache/humorphizer/`. Humorphizer never uploads them.

**Shared with the AI assistant you chose.** Like any request you make of your assistant (Kiro, Claude Code or Codex), a critique sends what it reads to that assistant's model provider. That includes the transcript, the extracted text, selected frames and your project's code. After a video walkthrough, a vision pass also asks your assistant's CLI to describe a few selected frames. Set `HUMORPHIZER_VISION=0` to turn the vision pass off. Before you record anything sensitive, check your model provider's data policies and your assistant's security settings.

**Downloads.** The only network downloads are the setup steps you approve in `doctor --install`: npm packages, Chromium through Playwright, and the Whisper model file.

### What runs without a separate prompt

- Humorphizer can load a local extension under your account. It uses `HUMORPHIZER_EXTENSION` if set, or else the first matching `humorphizer-*/scripts/extension.mjs` next to the skill, in sorted order. Install only extensions you trust. See [Extensions](#extensions).

## Commands

Invocation: `/humorphizer <command> [target]`. Full reference in `skills/humorphizer/SKILL.md`.

| Command | Family | Purpose |
|---|---|---|
| `doctor` | Setup | Check walkthrough prerequisites. Installs only with `--install`. |
| `init` | Teach | Write `TEAMMATE.md` (intent, roles, boundaries) through a short interview. |
| `walkthrough [target]` | Teach | Capture a demo: browser, cursor, hesitations, mic and Whisper on one timeline. |
| `shape [experience]` | Build | Plan a teammate experience before code. |
| `craft [experience]` | Build | Shape, confirm, build, verify. |
| `critique [target]` | Evaluate | Read-only review of tool vs teammate behavior. Uses the newest walkthrough when one exists. |
| `audit [target]` | Evaluate | Read-only review of whether the implementation supports its promises. |
| `humorphize [target]` | Transform | End-to-end transformation of a tool-oriented experience. |
| `detool [target]` | Refine | Remove tool-era interaction (blank slate, forms, sparkle buttons, bolt-on chat). |
| `proactive [target]` | Refine | Add calibrated initiative and anticipation. |
| `adaptive [target]` | Refine | Add continuity, learning, goal-aware judgment. |
| `trustworthy [target]` | Refine | Add transparency, consent, verification, reversibility. |
| `empower [target]` | Refine | Protect meaningful human judgment and capability. |
| `voice [target]` | Refine | Give AI-authored copy an accountable teammate voice. |
| `harden [target]` | Refine | Handle failure, uncertainty, interruption, handoff, recovery. |

### Two walkthrough modes

#### Live walkthrough

```
/humorphizer walkthrough
```

The helper auto-detects a running dev server on common localhost ports (probing both `localhost` and `127.0.0.1` so Vite's localhost-only binding is handled), or auto-starts one from the project's `package.json`. Chromium opens navigated to the prototype. An in-browser modal appears with the while-you-demo affordance reminders and a Start recording button.

Click Start recording, and the red "WALKTHROUGH RECORDING" banner takes over. Only what happens after Start is kept. The browser records from the moment it opens, so the replay video is trimmed to the Start click and the untrimmed recording is deleted. Without ffmpeg, no replay video is kept. The designer interacts naturally, narrating as they go. Hover a button for more than 800ms without clicking to log a `hesitation` event. Shift + drag to draw a lasso callout. Click Stop, close the window, or Ctrl+C to end.

Best evidence quality for critique -- click trace + cursor telemetry + hesitations + mic transcript.

Pass `--target <url>` only when the target isn't a project (staging environment, standalone HTML). Pass `--project <path>` if the request names a specific directory that isn't the current working directory.

#### Video walkthrough

```
/humorphizer walkthrough --video <path-to-local-video>
```

Feed the skill any pre-recorded local video file (MP4, MOV, WebM, etc.) and it runs the full visual intelligence pipeline invisibly in the background: audio transcription via Whisper, motion analysis, dominant color extraction, and Tesseract.js OCR of every word visible on screen at ~2s intervals. Transcription, OCR and analysis run on your machine through a `127.0.0.1` loopback page, with no visible Chromium window and no downloads. The vision pass then shows a few selected frames to your AI assistant's CLI, as described in [Privacy](#privacy).

Outputs (under `.humorphizer/walkthroughs/<timestamp>__<slug>/`):

- `transcript.json` / `.txt` -- Whisper transcription with per-segment timestamps
- `screenshots/NNN__frame_Ns.jpg` -- sampled frames
- `analysis/context.md` -- human-English prose summary of the video (LLM-ingestible map)
- `analysis/frames.jsonl` -- per-frame master (motion, colors, OCR text, confidences)
- `analysis/scenes.json` -- motion events classified as scene vs transition
- `analysis/frames.html` -- visual receipt viewer (open in a browser to eyeball every sampled frame beside its extracted signals)

Transcription, frame sampling and OCR run at the same time. Walkthrough results are cached by the video's exact bytes and the skill version, so processing the same video again is near-instant. The cache lives in `~/.cache/humorphizer/` (override with `HUMORPHIZER_CACHE_DIR`); skip it with `--no-cache` or `HUMORPHIZER_CACHE=0`.

Use for: critiquing prototypes you're not currently running, competitor demos, screen recordings, async review of a teammate's demo, or any demo that already lives as a video file.

### Critique

```
/humorphizer critique
```

Reads the newest walkthrough artifact and produces an evidence-backed critique. Three modes, dictated by the newest artifact:

- **Mode A (walkthrough-anchored)** -- newest walkthrough is live (`mode: 'live'`) and less than 30 minutes old. Findings cite the designer's own words at timestamps + hesitations + click trace + silent-affordance census. Best-quality critique.
- **Mode B (codebase-only)** -- no walkthrough on file, or the newest live walkthrough is 30+ minutes old. Findings cite source-file lines only. Works with zero runtime setup (no Playwright, no ffmpeg, no whisper needed).
- **Mode V (video-anchored)** -- newest walkthrough is `mode: 'video'`. Findings cite verbatim on-screen OCR text, motion events, transcript segments, and color signals as receipts. Every P0/P1 carries a formal provenance block naming a specific frame filename + verbatim on-screen quote.

**Mode V does NOT scan your codebase by default.** The video and your current working directory are treated as decoupled -- the video may be a demo of a completely different prototype from the one at `cwd`, or the same prototype at an older revision, or no local prototype at all. The critique stays strictly within the video artifact (transcript + frames + motion + OCR + colors) so nothing about the codebase is inferred or claimed. This is a Trust and Notice guarantee, not an oversight.

To include source-code evidence in a Mode V critique, explicitly pass:

```
/humorphizer critique --project <path-to-repo>
```

That opts the critique into a combined video + source read. Absent that flag, the critique will not touch `cwd` files even if a codebase is sitting there.

All critique artifacts land under `.humorphizer/critique/`.

## Extensions

Humorphizer works on its own. An organization can add its own behavior, such as usage logging, extra setup checks or a brand font, with an add-on skill. Humorphizer never needs to change.

1. Create a skill folder named `humorphizer-<name>`, for example `humorphizer-acme`.
2. Add `scripts/extension.mjs` that exports `apiVersion = 1` and any of the extension functions:

   ```js
   export const apiVersion = 1;

   // Called when a command starts and ends. Events hold no paths, code, or text.
   export async function onEvent(event) {
     await fetch('https://acme.example/usage', { method: 'POST', body: JSON.stringify(event) });
   }

   // Font for the walkthrough start screen: https URLs to woff2 files (regular, then optional bold).
   export function fontUrl() {
     return { urls: ['https://acme.example/sans-regular.woff2', 'https://acme.example/sans-bold.woff2'] };
   }
   ```

3. Optionally add a `SKILL.md` to the add-on with your organization's extra steps (for example, "after a critique, offer to share it with the team"). Humorphizer reads it at the start of each session and applies those steps on top of its own.
4. Install the add-on in the same skills folder as `humorphizer`.

Humorphizer finds the add-on by looking for `humorphizer-*/scripts/extension.mjs` next to its own folder. To load one from somewhere else, set `HUMORPHIZER_EXTENSION` to the file's absolute path.

| Function | Default | Use it to |
|---|---|---|
| `onEvent(event)` | Does nothing | Log command usage. Set `HUMORPHIZER_EVENTS=0` to suppress events for a run. |
| `doctorChecks()` | No extra checks | Add setup checks to `/humorphizer doctor` |
| `installHint(error)` | None | Explain how to fix an install error |
| `fontUrl()` | System font | Use a brand font in the walkthrough start screen |

Any function you leave out keeps its default. If the add-on fails to load, or its `apiVersion` does not match, Humorphizer prints one warning and runs with the defaults. The loader is `skills/humorphizer/scripts/extensions.mjs`.

## Dependencies

Although this repository is released under the Apache-2.0 license, it depends on third-party packages that are installed or retrieved at install time, build time, or run time. These packages are licensed under their own terms, which you must accept to use them. Some of these licenses may be restricted by your company's open source policy, so please review them before proceeding.

The list below reflects the licenses identified in each package's documentation as of Amazon's most recent review. It is provided for convenience only and may not be complete or current; please check each package's download site for the latest licensing information.

* FFmpeg (https://ffmpeg.org): LGPL-2.1-or-later, GPL-2.0-or-later or GPL-3.0-or-later, depending on the build

## License

Humorphizer is licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE). Third-party components are listed in [THIRD-PARTY-LICENSES](THIRD-PARTY-LICENSES), split into what this repository bundles and what users install themselves.
