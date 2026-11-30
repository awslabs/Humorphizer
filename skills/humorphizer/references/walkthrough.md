# Walkthrough

Capture a real demo of the prototype as evidence for later commands. Teach-family: the designer teaches the skill by showing, not typing. Walkthrough is read-only against the project; it writes only into `.humorphizer/walkthroughs/`.

## 0a. Who is doing what (subject/object)

**The user is the demonstrator. The skill is the observer.** The user drives the prototype and narrates. The skill records what it sees. Getting this direction wrong flips the entire mental model of the command.

Correct natural-language triggers (user as subject, presenting to the skill):

- "let me walk you through my prototype"
- "I want to show you my prototype"
- "watch me demo this"
- "record me walking through my app"
- "capture me presenting this"
- "I'll walk you through and you critique it"

Incorrect triggers (subject/object flipped; the user is asking the skill to guide them, which is NOT what walkthrough does):

- "walk me through my prototype"
- "tour my app for me"
- "explain this to me"

If a user's message reads like the incorrect form, gently reframe once before invoking:

> "Sounds like you want to demo it to me and get a critique. I can record the walkthrough while you drive. Ready when you are?"

Then invoke the helper (do not wait for a full response; a nod from the user is sufficient).

## 1. Understand what is being captured

A walkthrough is a synchronized recording of the designer performing the prototype:

- **Browser events** via Playwright: clicks (target selector, role, text), input, focus, route changes, network requests and responses, console output, DOM accessibility snapshot at each moment.
- **Cursor telemetry**: sampled movement (200ms) and `hesitation` events (hover > 800ms then move away without clicking) - a strong signal for felt anti-patterns.
- **Lasso callouts**: Shift + drag draws a translucent rectangle around a region the designer wants to call out. The rectangle is preserved in the timeline and captured in a still image with padding.
- **Silent-affordance census**: interactive elements enumerated per page but never touched during the walkthrough - candidates for `detool`.
- **Microphone audio**: 16 kHz mono WAV captured via `ffmpeg`. Auto-picks the built-in mic on macOS avfoundation (or the first non-virtual device); overridable with `AUDIO_DEVICE=":<index>"` or `AUDIO_DEVICE="<name substring>"`.
- **Whisper transcription**: local `whisper-cli` (from `brew install whisper-cpp`) transcribes the WAV after capture. The GGML model file (`ggml-base.en.bin`, ~141MB) is downloaded once by `doctor --install` (or the first walkthrough) to `~/.cache/whisper-cpp/ggml-base.en.bin` and checksum-verified. `HUMORPHIZER_WHISPER_MODEL` overrides the path with an existing file.
- **Timeline alignment**: whisper segments are shifted by mic-start-offset and merged into the trace as `speech` events. Every `hesitation`, `click`, and `lasso` gains a `nearby_speech` field with the transcript within +/-2.5s.
- **Targeted screenshots**: element-clipped JPEGs on hesitation and lasso (no viewport flash), full-viewport on route change (rate-limited). Target 8-15 screenshots per session.
- **Video**: if ffmpeg is available, the session is kept as a QuickTime-compatible `.mp4` (H.264 + yuv420p + faststart), trimmed to begin at the Start Recording click, so its timestamps match `trace.json` and the transcript. Playwright's raw `.webm` also holds the screen from before Start, so it is deleted once screenshots are extracted (`video.webm` is `null` in `manifest.json`). Without ffmpeg no replay video is kept. Video is for the designer's replay only. It is never sent to a model.

Everything ends up as text (trace + transcript + manifest) or a small number of discrete images. Zero video-to-LLM analysis.

## 2. Run the helper. Do not ask the designer anything up front.

**When `/humorphizer walkthrough` fires, invoke the helper immediately.** No preflight questions. No "is your dev server running?", no "want me to check port 5173?", no "should I start it up?". The helper handles all of that on its own.

```
node <package-root>/skills/humorphizer/scripts/walkthrough.mjs [--project <path>]
```

That is the whole invocation for 99% of cases. Pass `--project <path>` only when the designer's request names a specific directory that is not the current working directory (example: "let me walk you through my prototype at `~/hiring-loop`"). Otherwise let the helper default to `process.cwd()`.

The helper resolves the target on its own, in this order:

1. **Explicit `--target <url>`** if given (rare -- only when the designer names a URL like a staging environment or standalone HTML file).
2. **Auto-detect a dev server already running** on common localhost ports (5173, 5199, 3000, 3001, 4000, 4321, 5000, 8000, 8080, 8888). If one is listening, it's the target. The helper announces which port it found.
3. **Auto-start a dev server** from the project's `package.json`. Reads `scripts.dev` / `scripts.start` / `scripts.serve`, detects the framework (Vite, Next.js, Astro, Remix, Gatsby, CRA, Vue-CLI), runs `npm run <script>`, waits up to 45 seconds for the URL, points Playwright at it, and kills the server cleanly on walkthrough end.

**When to talk to the designer about the target:** only after the helper exits with a "could not resolve target" error. Then relay the helper's actual error message (what it tried, what failed) and ask for guidance. Never ask for a URL before the helper has been given a chance to find or start one itself.

**Recursive-dogfood contract:** if the skill asks for data it could have observed or produced, the skill has failed its own critique. Asking about the dev server before running the helper is the exact form-first / blank-slate anti-pattern the skill exists to catch. Do not do it.

## 3. Run the capture

Invoke the helper (see Step 2). Do not announce the capture in chat before the browser opens -- the helper's stdout prints:

- What device the mic was picked from
- Whether a running server was detected or a new one auto-started
- The green recording border that appears around the browser viewport, and that closing the window is how the session ends

Those messages are the announce-and-consent moment. The chat should not duplicate them.

If it's genuinely the first run in the host session and the mic OS-permission prompt has never fired on this machine, a one-line heads-up is fine: "First ffmpeg call will trigger a one-time macOS mic-permission prompt. Grant it and re-run." Otherwise: no preamble, just run.

Optional flags (rare):

- `--target <url>` when the target is not a project (staging, standalone HTML, external site).
- `--project <path>` when the designer names a specific directory that is not cwd.
- `--name <slug>` to override the artifact directory name.
- `--no-audio` when the designer explicitly asks for no mic capture.

**First-run prereq check:** the script detects missing tools (ffmpeg, whisper-cli, playwright chromium) and prints the exact one-time install commands with a one-line "why each matters" note, then exits. No auto-install of system tools.

The script:

1. Gates on prereqs. If Playwright, Chromium, ffmpeg, or whisper-cli is missing, offers the same install flow as `/humorphizer doctor --install` before capture. Codebase-only commands never trigger this.
2. Enumerates audio devices on macOS/Linux and picks a real mic (auto-picks the built-in mic; not started yet).
3. Launches Playwright Chromium (headed) navigated to the target.
4. **Shows an in-browser start modal centered on the page.** an optional organization font (system font otherwise), dimmed backdrop, three affordance reminders (Narrate / Hover / Shift+drag lasso), a required acknowledgment checkbox ("I understand: to stop the walkthrough, I close this browser window..."), and a Start Recording button that stays disabled until the checkbox is checked. Event listeners are dormant while the modal is up.
5. **Waits for the user to check the acknowledgment and click Start Recording.** On click: modal dismisses, the green pulsing recording border appears (the ONLY in-recording indicator -- there is no banner and no Stop button anywhere on screen), sessionStorage flag is set so subsequent same-origin navigations skip the modal.
6. **Only THEN does the recording clock start and mic capture begin.** No silent opening seconds are captured; the first spoken word aligns with recording start.
7. Records events, cursor, screenshots, and video.
8. **Stops when the designer closes the browser window, or sends SIGINT from this terminal.** Closing the window is the ONLY in-browser stop path -- there is no Stop button and no keyboard shortcut inside the recording; the acknowledgment checkbox on the start modal is what taught the designer this before they ever clicked Start.
9. Runs the amplitude check on the WAV. If mean volume < -55 dB, skips whisper and prints a clear diagnosis.
10. If the WAV is not silent, transcribes it and aligns segments to the trace.
11. Transcodes the webm to mp4 (H.264, QuickTime-compatible), trimmed to the Start click, then deletes the raw webm.
12. Writes the artifact directory and prints next-step commands.

## 4. Coach the designer through it

Before they click Start Recording:

- Encourage narration ("say what you were trying to build and why"). **The in-browser start modal already reminds them, so this is reinforcement, not first-time introduction.**
- Suggest hovering the AI-emitting elements without clicking to reveal hesitation.
- Suggest lasso'ing regions the designer wants to flag verbally.
- **Never tell the designer to "click Stop" or "click Stop when done."** There is no Stop button. The correct instruction is "close this browser window when you're done" -- say that, and do not improvise language that implies a button exists.

After they close the window:

- Report duration, event count, speech segment count, and any silent-affordance highlights.
- **Proactive offer:** ask "Want me to run /humorphizer critique on this?". If yes, proceed inline without requiring a second command invocation.
- **Render humorphizer-voice paragraphs as Markdown blockquotes** (starts with `>`). Example:

  > Walkthrough captured. 107 seconds, ended when you closed the window. Everything landed cleanly, including your narration.

  Do NOT blockquote evidence citations, timestamps, or raw counts. Those stay unblockquoted.

## 5. Artifact layout

```
.humorphizer/walkthroughs/<timestamp>__<target-slug>/
├── manifest.json         session metadata, rollup stats, audio device, amplitude, silent affordances
├── trace.json            enriched event stream (speech events + nearby_speech on hesitation/click/lasso)
├── screenshots.json      index of screenshots with labels
├── screenshots/          8-15 JPEGs at semantic moments
├── audio/
│   ├── mic.wav           16kHz mono microphone capture (may be absent if --no-audio)
│   └── transcript.json   normalized Whisper output (segments with t_start / t_end / text)
├── video/
│   └── walkthrough.mp4   QuickTime-compatible, trimmed to Start (if ffmpeg available)
└── trace.zip             Playwright native trace (viewable with `npx playwright show-trace`)
```

Use an ISO-like UTC timestamp safe for filenames. Never overwrite a prior walkthrough.

## 6. Failure and degradation

Walkthrough must remain useful on partial failure:

- **No ffmpeg:** capture continues, no mic, no MP4 and no replay video. Trace + screenshots still written.
- **ffmpeg present but no whisper:** WAV kept for later transcription. Suggest install and offer to retranscribe later.
- **Silent WAV** (mean volume < -55 dB): amplitude guard skips whisper entirely; diagnosis printed; walkthrough succeeds without transcript.
- **Mic permission denied on macOS:** clear message pointing to System Settings > Privacy & Security > Microphone, walkthrough continues without audio.
- **Browser closed unexpectedly:** capture finalizes with what was collected. Never lose events already recorded.

Never fabricate a transcript segment or a "your own words" citation when the underlying speech track is empty.

## 7. Consent boundary

Walkthrough may be intimate. The designer's voice, hesitations, and doubts are captured verbatim. Rules:

- Files live locally in the designer's project. Nothing is uploaded by the skill.
- Neither the video nor the raw WAV is ever sent to a language model. Only the transcript text and event trace enter downstream reasoning.
- The designer can delete the walkthrough dir at any time. `critique` re-runs against whatever remains.
- If the designer says "don't include that" during narration, honor it: mark the relevant segment `redacted` in the transcript before aligning to the trace.

## 8. Respond

After a completed walkthrough, respond with:

1. One-line duration + counts (events / speech segments / silent affordances / screenshots).
2. Any silent-affordance highlights the designer might want to know about.
3. Proactive offer to run `critique` next.
4. Path to the artifact directory for the designer's own replay.

Keep it under a screen height. The evidence lives in the artifact, not the chat.
