#!/usr/bin/env node
// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
/**
 * Humorphizer walkthrough helper.
 *
 * Captures a synchronized recording of the designer performing their prototype:
 *   - Browser events via Playwright (clicks, focus, input, route changes,
 *     hesitations, lasso callouts, network, console)
 *   - Cursor telemetry sampled every 200ms
 *   - Microphone audio (16 kHz mono WAV) via system `ffmpeg`
 *   - Whisper transcript via system `whisper-cli`
 *   - Trace with speech events merged and `nearby_speech` on hesitations/clicks/lasso
 *   - Element-clipped JPEG screenshots at semantic moments
 *   - Full-session video (webm; transcoded to mp4 when ffmpeg+libx264 available)
 *
 * All artifacts land under `<cwd>/.humorphizer/walkthroughs/<timestamp>__<slug>/`.
 *
 * Behavior notes:
 *   - Prereqs are gated via `/humorphizer doctor`
 *   - Target detection tries `localhost` as well as 127.0.0.1 (Vite binds to localhost)
 *   - An in-browser start modal lists while-you-demo reminders; mic capture
 *     defers until the user clicks Start Recording, so no silent opening
 *     seconds are captured
 *   - ANSI orange for humorphizer-voice terminal output (NO_COLOR honored)
 */

import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import https from 'node:https';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { runInstall, checkPrereqs, allPresent } from './doctor.mjs';
import { instrument } from './lifecycle.mjs';
import { ext } from './extensions.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Skill version recorded in every manifest, read from SKILL.md frontmatter so
// it can't drift from the release. Falls back to 'unknown' if unreadable.
const SKILL_VERSION = (() => {
  try {
    const md = fs.readFileSync(path.join(__dirname, '..', 'SKILL.md'), 'utf8');
    const m = md.match(/^version:\s*([^\s]+)/m);
    return m ? m[1] : 'unknown';
  } catch { return 'unknown'; }
})();

// -----------------------------------------------------------------------------
// ANSI color helpers (same convention as doctor.mjs)
// -----------------------------------------------------------------------------
const noColor = !!process.env.NO_COLOR || !process.stdout.isTTY;
const ORANGE = noColor ? '' : '\x1b[38;5;208m';
const DIM = noColor ? '' : '\x1b[2m';
const RESET = noColor ? '' : '\x1b[0m';
function voice(text) { return `${ORANGE}${text}${RESET}`; }
function dim(text) { return `${DIM}${text}${RESET}`; }

let isDirectRun = false;
try {
  if (process.argv[1]) {
    const scriptReal = fs.realpathSync(fileURLToPath(import.meta.url));
    const argvReal = fs.realpathSync(process.argv[1]);
    isDirectRun = scriptReal === argvReal;
  }
} catch {
  isDirectRun = process.argv[1] && (
    import.meta.url === `file://${process.argv[1]}` ||
    fileURLToPath(import.meta.url) === process.argv[1]
  );
}

// -----------------------------------------------------------------------------
// CLI parse
// -----------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { target: null, name: null, noAudio: false, project: null, video: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--target') opts.target = argv[++i];
    else if (a === '--project') opts.project = argv[++i];
    else if (a === '--name') opts.name = argv[++i];
    else if (a === '--no-audio') opts.noAudio = true;
    else if (a === '--video') opts.video = argv[++i];
    else if (a === '--no-cache') opts.noCache = true;
    else if (a === '--help' || a === '-h') { printHelp(); process.exit(0); }
    else if (a.startsWith('--')) {
      console.warn(`[walkthrough] unknown flag: ${a}`);
    }
  }
  return opts;
}

function printHelp() {
  console.log(`Usage: node walkthrough.mjs [--target <url>] [--project <path>] [--name <slug>] [--no-audio]
       node walkthrough.mjs --video <path-or-url> [--name <slug>]

Live mode (default): launches a headed Chromium session against a running prototype.

  --target <url>    Local dev server URL. Optional. If omitted, auto-detects
                    (or starts) the dev server for --project (or cwd).
  --project <path>  Path to a web-app project (contains package.json with a
                    dev/start/serve script). Default: current working directory.
                    Ignored when --target is set.
  --name <slug>     Optional artifact directory slug.
  --no-audio        Skip microphone capture. (Or set NO_AUDIO=1.)

Video mode: processes a pre-recorded prototype video into a walkthrough artifact.
No Chromium, no browser events, no microphone. Extracts audio from the video's
audio track, runs Whisper transcription, writes a walkthrough manifest tagged
mode='video'. Critique of the resulting artifact does NOT scan the current
codebase by default (video and codebase are decoupled; opt in explicitly).

  --video <path-or-url>  Local file path OR http(s):// URL to a video file.
                         Supported: any format ffmpeg can read (mp4, mov, webm,
                         mkv, etc.). URL must be a direct link to the video
                         file (YouTube / streaming sites not supported yet).
  --no-cache             Recompute everything even if this exact video was
                         processed before (or set HUMORPHIZER_CACHE=0).

Environment:
  AUDIO_DEVICE      Force a specific mic (macOS avfoundation index or name substring).
  NO_AUDIO=1        Same as --no-audio.
  NO_COLOR=1        Disable ANSI colored voice output.`);
}

const opts = parseArgs(process.argv.slice(2));
if (process.env.NO_AUDIO === '1') opts.noAudio = true;

// -----------------------------------------------------------------------------
// Playwright loader -- lazy, run AFTER doctor verifies prereqs
// -----------------------------------------------------------------------------

let chromium;
async function loadChromium() {
  // Installs land outside the skill tree (doctor.mjs externalNpmDir()). That
  // location is outside Node's module-resolution walk-up from this file's
  // directory, so it must be tried explicitly, before the bare import that
  // only finds an install made inside the scripts folder.
  const home = process.env.HOME || process.env.USERPROFILE || '.';
  const externalDir = process.env.HUMORPHIZER_NPM_PREFIX || path.join(home, '.cache', 'humorphizer', 'npm');
  const externalPkg = path.join(externalDir, 'node_modules', 'playwright', 'package.json');
  if (fs.existsSync(externalPkg)) {
    const req = (await import('module')).createRequire(import.meta.url);
    const pw = req(path.join(externalDir, 'node_modules', 'playwright'));
    chromium = pw.chromium;
    return;
  }
  // In-tree location -- bare import walks up from this file's own
  // directory and finds skills/humorphizer/scripts/node_modules/ unchanged.
  const pw = await import('playwright');
  chromium = pw.chromium;
}

// -----------------------------------------------------------------------------
// FFmpeg discovery + amplitude analysis
// -----------------------------------------------------------------------------

function findFfmpeg() {
  // Explicit override first, so a host where ffmpeg is neither on PATH nor
  // installed via pip can still be pointed at one.
  const override = process.env.HUMORPHIZER_FFMPEG;
  if (override) {
    const check = spawnSync(override, ['-version'], { stdio: 'ignore' });
    if (check.status === 0) return override;
  }
  const which = spawnSync('which', ['ffmpeg'], { encoding: 'utf8' });
  if (which.status === 0 && which.stdout.trim()) {
    const p = which.stdout.trim();
    const check = spawnSync(p, ['-version'], { stdio: 'ignore' });
    if (check.status === 0) return p;
  }
  // Fallback: imageio-ffmpeg bundled binary. Some Linux hosts ship no ffmpeg
  // package, but that wheel includes a static build with libvpx-vp9. Ask the
  // library where its binary is rather than hardcoding the path: the path
  // embeds the Python minor version and the architecture, so it differs
  // between hosts and between interpreters on the same host. Matches
  // doctor.mjs prereq detection.
  const imageio = spawnSync(
    'python3',
    ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],
    { encoding: 'utf8' });
  if (imageio.status === 0 && imageio.stdout.trim()) {
    const p = imageio.stdout.trim();
    const check = spawnSync(p, ['-version'], { stdio: 'ignore' });
    if (check.status === 0) return p;
  }
  return null;
}
export { findFfmpeg };

function analyzeWavAmplitude(wavPath, ffmpegPath) {
  const r = spawnSync(ffmpegPath,
    ['-hide_banner', '-nostats', '-i', wavPath, '-af', 'volumedetect', '-f', 'null', '-'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const stderr = r.stderr || '';
  const mean = stderr.match(/mean_volume:\s*(-?[\d.]+)\s*dB/);
  const max = stderr.match(/max_volume:\s*(-?[\d.]+)\s*dB/);
  const mean_dB = mean ? parseFloat(mean[1]) : null;
  const max_dB = max ? parseFloat(max[1]) : null;
  return { mean_dB, max_dB, silent: mean_dB !== null && mean_dB < -55 };
}

// trimStartMs drops the pre-Start-click lead-in (the consent interstitial,
// however long the user left it open) so mp4 time 0 == Start click, the same
// clock as trace.json and the transcript. -ss after -i is frame-accurate.
function transcodeToMp4(inputWebm, outputMp4, ffmpegPath, trimStartMs = 0) {
  return new Promise((resolve, reject) => {
    const trim = trimStartMs > 0 ? ['-ss', (trimStartMs / 1000).toFixed(3)] : [];
    const args = ['-y', '-i', inputWebm, ...trim, '-c:v', 'libx264', '-preset', 'fast',
      '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', outputMp4];
    const p = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    p.stderr.on('data', d => { stderr += d.toString(); });
    p.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg ${code}: ${stderr.slice(-400)}`)));
    p.on('error', reject);
  });
}

// -----------------------------------------------------------------------------
// Mic capture
// -----------------------------------------------------------------------------

function listAudioDevicesMacOS(ffmpegPath) {
  const r = spawnSync(ffmpegPath,
    ['-hide_banner', '-f', 'avfoundation', '-list_devices', 'true', '-i', ''],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const stderr = r.stderr || '';
  const devices = [];
  let inAudio = false;
  for (const line of stderr.split('\n')) {
    if (/AVFoundation video devices:/.test(line)) { inAudio = false; continue; }
    if (/AVFoundation audio devices:/.test(line)) { inAudio = true; continue; }
    if (!inAudio) continue;
    const m = line.match(/\[AVFoundation[^\]]+\]\s+\[(\d+)\]\s+(.+)/);
    if (m) devices.push({ index: m[1], name: m[2].trim() });
  }
  return devices;
}

function pickMic(devices) {
  const override = process.env.AUDIO_DEVICE;
  if (override) {
    const byIdx = devices.find(d => d.index === override.replace(/^:/, ''));
    if (byIdx) return { ...byIdx, reason: 'override-index' };
    const byName = devices.find(d => d.name.toLowerCase().includes(override.toLowerCase()));
    if (byName) return { ...byName, reason: 'override-name' };
    console.warn(`[walkthrough] AUDIO_DEVICE="${override}" not found; ignoring`);
  }
  const builtin = devices.find(d => /built.?in|macbook|internal/i.test(d.name));
  if (builtin) return { ...builtin, reason: 'built-in' };
  const virtualRe = /blackhole|loopback|ishowu|screenflow|aggregate|multi-?output|soundflower|virtual/i;
  const real = devices.find(d => !virtualRe.test(d.name));
  if (real) return { ...real, reason: 'non-virtual' };
  return devices[0] ? { ...devices[0], reason: 'fallback-first' } : null;
}
export { pickMic };

// On macOS, ffmpeg's avfoundation input drops chunks of the mic's 48 kHz audio,
// and the WAV skips each missing chunk instead of filling the gap with silence.
// The WAV comes out shorter than the session (a MacBook's built-in mic kept
// 34.8 s of a 40 s recording), so speech lands earlier and earlier against the
// trace. Stamping each chunk with the wall clock as it arrives turns a dropped
// chunk into a gap in the timestamps, and aresample's async mode fills each gap
// with silence. The WAV then keeps the session's length, and its clock matches
// the trace's.
const MAC_MIC_INPUT_OPTS = ['-use_wallclock_as_timestamps', '1'];
const MAC_MIC_FILTER_ARGS = ['-af', 'aresample=async=1:first_pts=0'];

async function startMicCapture(outputWav, ffmpegPath) {
  const platform = process.platform;
  let inputArgs = null;
  let filterArgs = [];
  let deviceLabel = null;
  if (platform === 'darwin') {
    const devices = listAudioDevicesMacOS(ffmpegPath);
    if (devices.length) {
      console.log(dim('[walkthrough] avfoundation audio devices:'));
      for (const d of devices) console.log(dim(`[walkthrough]   [${d.index}] ${d.name}`));
      const picked = pickMic(devices);
      if (picked) {
        inputArgs = [...MAC_MIC_INPUT_OPTS, '-f', 'avfoundation', '-i', `:${picked.index}`];
        deviceLabel = `${picked.name} (:${picked.index}, ${picked.reason})`;
        console.log(dim(`[walkthrough] selected mic: ${deviceLabel}`));
      }
    }
    if (!inputArgs) inputArgs = [...MAC_MIC_INPUT_OPTS, '-f', 'avfoundation', '-i', ':0'];
    filterArgs = MAC_MIC_FILTER_ARGS;
  } else if (platform === 'linux') {
    inputArgs = ['-f', 'pulse', '-i', process.env.AUDIO_DEVICE || 'default'];
    deviceLabel = 'pulse ' + (process.env.AUDIO_DEVICE || 'default');
  } else {
    console.warn(`[walkthrough] mic capture not supported on ${platform}`);
    return null;
  }
  const args = ['-loglevel', 'error', ...inputArgs, ...filterArgs, '-ac', '1', '-ar', '16000',
    '-acodec', 'pcm_s16le', '-y', outputWav];
  const startedAt = Date.now();
  const proc = spawn(ffmpegPath, args, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stderr = '';
  proc.stderr.on('data', d => { stderr += d.toString(); });
  await new Promise(r => setTimeout(r, 1500));
  if (proc.exitCode !== null) {
    console.warn('[walkthrough] mic capture failed to start:');
    console.warn(stderr.split('\n').filter(l => l.trim()).slice(-4).join('\n'));
    if (/permission|denied/i.test(stderr)) {
      console.warn(voice('[walkthrough] macOS: System Settings > Privacy & Security > Microphone; grant your terminal access, re-run.'));
    }
    return null;
  }
  console.log(dim(`[walkthrough] mic recording -> ${path.basename(outputWav)}`));
  return {
    startedAt, outputWav, deviceLabel,
    async stop() {
      if (proc.exitCode !== null) return { ok: false, reason: 'already-exited' };
      proc.kill('SIGINT');
      const exited = await Promise.race([
        new Promise(r => proc.on('exit', () => r(true))),
        new Promise(r => setTimeout(() => r(false), 3000))
      ]);
      if (!exited) proc.kill('SIGKILL');
      if (!fs.existsSync(outputWav)) return { ok: false, reason: 'no-file' };
      return { ok: true, sizeBytes: fs.statSync(outputWav).size };
    }
  };
}
export { startMicCapture };

// -----------------------------------------------------------------------------
// Whisper discovery + model + transcription
// -----------------------------------------------------------------------------

function findWhisper() {
  // whisper.cpp only. The Python openai-whisper CLI (`whisper`) is not used:
  // it loads a pickle-based PyTorch checkpoint that Humorphizer can't verify.
  for (const name of ['whisper-cli', 'whisper-cpp']) {
    const w = spawnSync('which', [name], { encoding: 'utf8' });
    if (w.status === 0 && w.stdout.trim()) return { path: w.stdout.trim(), variant: 'whisper.cpp' };
  }
  return null;
}
export { findWhisper };

const DEFAULT_MODEL_CACHE = path.join(os.homedir(), '.cache', 'whisper-cpp');
const DEFAULT_MODEL_PATH = path.join(DEFAULT_MODEL_CACHE, 'ggml-base.en.bin');

function resolveModelPath() {
  const override = process.env.HUMORPHIZER_WHISPER_MODEL;
  if (override && fs.existsSync(override)) return override;
  return DEFAULT_MODEL_PATH;
}

// Downloaded once on first use, then cached. A model file is used only if its
// SHA-256 is in ALLOWED_MODEL_SHA256, checked on every run, so a truncated,
// substituted or tampered file never loads. The default download must match
// MODEL_SHA256 (base.en).
const MODEL_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin';
const MODEL_SHA256 = 'a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002';
// whisper.cpp GGML English models accepted through HUMORPHIZER_WHISPER_MODEL.
const ALLOWED_MODEL_SHA256 = {
  'a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002': 'ggml-base.en.bin',
  '921e4cf8686fdd993dcd081a5da5b6c365bfde1162e72b08d75ac75289920b1f': 'ggml-tiny.en.bin',
  'c6138d6d58ecc8322097e0f987c32f1be8bb0a18532a3f88f734d1bbf9c41e5d': 'ggml-small.en.bin',
};

function sha256File(p) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    fs.createReadStream(p).on('data', d => h.update(d)).on('error', reject).on('end', () => resolve(h.digest('hex')));
  });
}

function downloadTo(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < 5) {
        res.resume();
        return resolve(downloadTo(new URL(res.headers.location, url).toString(), dest, redirects + 1));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode}`)); }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
      file.on('error', reject);
    }).on('error', reject);
  });
}

export async function ensureModel() {
  const modelPath = resolveModelPath();
  if (modelPath !== DEFAULT_MODEL_PATH) {
    const got = fs.existsSync(modelPath) ? await sha256File(modelPath) : null;
    if (got && ALLOWED_MODEL_SHA256[got]) return modelPath;
    throw new Error(
      `HUMORPHIZER_WHISPER_MODEL points at ${modelPath}, which is not a known whisper.cpp model.\n` +
      `  Accepted files: ${Object.values(ALLOWED_MODEL_SHA256).join(', ')}, unmodified from\n` +
      `  https://huggingface.co/ggerganov/whisper.cpp. Unset the variable to use the default.`
    );
  }
  if (fs.existsSync(DEFAULT_MODEL_PATH)) {
    if (await sha256File(DEFAULT_MODEL_PATH) === MODEL_SHA256) return DEFAULT_MODEL_PATH;
    console.warn(dim('[walkthrough] cached Whisper model failed its checksum; downloading a fresh copy.'));
    fs.unlinkSync(DEFAULT_MODEL_PATH);
  }
  fs.mkdirSync(DEFAULT_MODEL_CACHE, { recursive: true });
  const tmp = `${DEFAULT_MODEL_PATH}.part`;
  console.log(dim('[walkthrough] downloading Whisper base.en model (~141MB, one-time)...'));
  try {
    await downloadTo(MODEL_URL, tmp);
    const got = await sha256File(tmp);
    if (got !== MODEL_SHA256) throw new Error(`checksum mismatch (got ${got})`);
    fs.renameSync(tmp, DEFAULT_MODEL_PATH);
  } catch (err) {
    try { fs.unlinkSync(tmp); } catch { /* nothing to clean */ }
    throw new Error(
      `Whisper model download failed: ${err.message}\n` +
      `  You can place a ggml-base.en.bin at ${DEFAULT_MODEL_PATH}\n` +
      `  or set HUMORPHIZER_WHISPER_MODEL to an existing model file.`
    );
  }
  console.log(dim('[walkthrough] whisper model ready'));
  return DEFAULT_MODEL_PATH;
}

async function transcribe(wavPath, whisper, outDir) {
  if (whisper.variant === 'whisper.cpp') {
    const model = await ensureModel();
    const base = path.join(outDir, 'transcript');
    const args = ['-m', model, '-f', wavPath, '-oj', '-of', base, '-l', 'en', '-t', '4', '--no-prints'];
    console.log(dim('[walkthrough] transcribing with whisper.cpp (base.en)...'));
    return new Promise((resolve) => {
      const p = spawn(whisper.path, args, { stdio: ['ignore', 'pipe', 'pipe'] });
      let stderr = ''; p.stderr.on('data', d => { stderr += d.toString(); });
      p.on('close', code => {
        if (code !== 0) { console.error('[walkthrough] whisper failed:', stderr.slice(-300)); return resolve(null); }
        const jsonPath = `${base}.json`;
        if (!fs.existsSync(jsonPath)) return resolve(null);
        try {
          const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
          const segs = (raw.transcription || []).map(s => ({
            t_start: (s.offsets?.from ?? 0) / 1000,
            t_end: (s.offsets?.to ?? 0) / 1000,
            text: (s.text || '').trim()
          })).filter(s => s.text);
          resolve({ segments: segs, language: 'en', variant: 'whisper.cpp' });
        } catch { resolve(null); }
      });
    });
  }
  return null;
}

function alignTranscriptToTrace(trace, transcript, micStartOffsetMs, windowMs = 2500) {
  if (!transcript?.segments?.length) return { events: trace, speechCount: 0, enriched: { hesitation: 0, click: 0, lasso: 0 } };
  const speech = transcript.segments.map(s => ({
    kind: 'speech', text: s.text, source: 'whisper',
    t: Math.max(0, Math.round(s.t_start * 1000 + micStartOffsetMs)),
    t_end: Math.max(0, Math.round(s.t_end * 1000 + micStartOffsetMs))
  }));
  const enriched = { hesitation: 0, click: 0, lasso: 0 };
  const KINDS = new Set(Object.keys(enriched));
  const nearby = t => speech.filter(sp => sp.t_end >= t - windowMs && sp.t <= t + windowMs).map(h => h.text).join(' ').trim() || null;
  const enrichedTrace = trace.map(e => {
    if (!KINDS.has(e.kind)) return e;
    const n = nearby(e.t);
    if (n) { enriched[e.kind]++; return { ...e, nearby_speech: n }; }
    return e;
  });
  return {
    events: [...enrichedTrace, ...speech].sort((a, b) => (a.t || 0) - (b.t || 0)),
    speechCount: speech.length,
    enriched
  };
}
export { alignTranscriptToTrace };

// -----------------------------------------------------------------------------
// Browser-injected script: START MODAL + recording border
// -----------------------------------------------------------------------------
//
// Two phases, gated by sessionStorage:
//   Phase 1 (session start): full-viewport modal blocks the page, shows the
//     while-you-demo affordance reminders, requires an explicit acknowledgment
//     checkbox (close-window-to-stop), and exposes a Start Recording button
//     that stays disabled until checked. Click sets sessionStorage flag, fires
//     [hz-start-clicked] console message, dismisses modal, and attaches the
//     green pulsing recording border. Event listeners are dormant during this
//     phase. No recording banner exists in either phase: it would cover demo
//     UI for the whole recording (see the note above buildRecordingBorder).
//   Phase 2 (post-click, and every subsequent page navigation same-origin):
//     modal skipped, border attached immediately, listeners activated.
//
// The Node side listens for [hz-start-clicked] before starting mic capture,
// so no silent opening seconds are recorded and the user's first spoken word
// aligns with recording start.
//
// The modal font is optional. An installed extension can supply font URLs
// (see extensions.mjs fontUrl()); the Node side passes them in as
// window.__hz_font. Without one, the modal uses the system font stack.
// font-display:swap renders the fallback immediately if the load is slow or
// blocked; the modal never blocks on font load.

const INJECT_JS = `
(() => {
  if (window.__hz_injected) return;
  window.__hz_injected = true;
  console.log('[hz] INJECT_JS starting, url=' + location.href);
  try {
    // Epoch ms, so the Node side can subtract its own Date.now()-based
    // startedAt and get Start-click-relative times on the same clock as
    // speech, requests and screenshots. Durations (dwell, idle) are
    // differences and are unaffected.
    const now = () => Date.now();
    const HZ_STARTED_KEY = '__hz_recording_started';

    // Optional font from an installed extension (window.__hz_font.urls:
    // regular, then optional bold). Without one, 'HzFont' is undefined and the
    // fallback stack in each font-family declaration applies.
    const fontStyle = document.createElement('style');
    fontStyle.setAttribute('data-hz-style', '1');
    const hzFontUrls = (window.__hz_font && Array.isArray(window.__hz_font.urls)) ? window.__hz_font.urls : [];
    const hzFace = (url, weight) => "@font-face{font-family:'HzFont';font-weight:" + weight + ";font-style:normal;font-display:swap;src:url('" + url + "') format('woff2');}";
    fontStyle.textContent = [
      hzFontUrls[0] ? hzFace(hzFontUrls[0], 400) : "",
      hzFontUrls[0] ? hzFace(hzFontUrls[1] || hzFontUrls[0], 700) : "",
      "@keyframes hzPulse{0%,100%{opacity:1}50%{opacity:.3}}",
      "@keyframes hzFadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}",
      "@keyframes hzFadeOut{from{opacity:1}to{opacity:0}}",
      "@keyframes hzBorderPulse{0%,100%{border-color:rgba(34,197,94,0.85)}50%{border-color:rgba(34,197,94,0.35)}}",
      "@keyframes hzBorderColor{0%,100%{background:rgba(34,197,94,0.85)}50%{background:rgba(34,197,94,0.35)}}"
    ].join('');

    // ------ Recording indicator ------
    // No recording banner. A banner would occupy fixed screen space for the
    // entire recording and could cover the demo UI it is meant to stay out of
    // the way of (a prototype's own top-right CTA, a full-bleed hero image).
    // The user has already acknowledged the single stop path (close the
    // window) via the required checkbox on the start modal before Start
    // Recording is clickable, so a persistent on-screen reminder is not
    // needed. The only in-recording affordance is the green pulsing border
    // (buildRecordingBorder, below): four thin edge-anchored strips, pointer-events:none, that never overlap page
    // content because they sit exactly on the viewport edge.

    // ------ Green pulsing recording border (Zoom-style; always visible during recording) ------
    // Uses FOUR independent strips (top/right/bottom/left) rather than a single
    // bordered div. A box-shadow inset or a CSS border both fail on some pages: the bottom edge would render invisibly on hosts
    // that mutate the viewport or add fixed-position elements at the base.
    // Four strips are bulletproof: even if one gets covered by page chrome,
    // the other three still show, and the overall visual message ("we are
    // recording") never disappears. Each strip is position:fixed anchored to
    // its edge, spans the FULL viewport dimension on its axis, uses 100vw or
    // 100vh explicitly, and pointer-events:none so clicks pass through.
    function buildRecordingBorder() {
      const wrap = document.createElement('div');
      wrap.setAttribute('data-hz-border', '1');
      // Wrapper is a no-op; strips are appended to it for easy teardown.
      wrap.style.cssText = "position:fixed;top:0;left:0;width:0;height:0;pointer-events:none;z-index:2147483644";
      const strips = [
        // Edge-anchored (top+left+right) instead of width:100vw so
        // scrollbar-width changes on nav can't tremor the overlay.
        // top: 3px tall, pinned to top edge across full width
        "position:fixed;top:0;left:0;right:0;height:3px;background:rgba(34,197,94,0.85);pointer-events:none;z-index:2147483644;animation:hzBorderColor 2.5s ease-in-out infinite",
        // right: 3px wide, pinned to right edge across full height
        "position:fixed;top:0;right:0;bottom:0;width:3px;background:rgba(34,197,94,0.85);pointer-events:none;z-index:2147483644;animation:hzBorderColor 2.5s ease-in-out infinite",
        // bottom: 3px tall, pinned to bottom edge across full width
        "position:fixed;bottom:0;left:0;right:0;height:3px;background:rgba(34,197,94,0.85);pointer-events:none;z-index:2147483644;animation:hzBorderColor 2.5s ease-in-out infinite",
        // left: 3px wide, pinned to left edge across full height
        "position:fixed;top:0;left:0;bottom:0;width:3px;background:rgba(34,197,94,0.85);pointer-events:none;z-index:2147483644;animation:hzBorderColor 2.5s ease-in-out infinite"
      ];
      for (const css of strips) {
        const s = document.createElement('div');
        s.style.cssText = css;
        wrap.appendChild(s);
      }
      return wrap;
    }

    // ------ Audio visualizer (mic amplitude bars in bottom-left corner) ------
    // Trust-earning affordance: shows the user LIVE that mic is picking up
    // sound during recording. States are explicit:
    //   OK      - green pulsing bars driven by real amplitude, dB readout
    //   SILENT  - bars flat + amber "MIC: SILENT" after ~0.6s of quiet
    //   BLOCKED - red "MIC: BLOCKED" if getUserMedia rejected
    //   NO API  - grey "MIC: N/A" if getUserMedia unavailable
    // Anchored above the bottom green border strip so the two never overlap.
    // Fails gracefully; never blocks the walkthrough.
    async function buildAudioVisualizer() {
      const container = document.createElement('div');
      container.setAttribute('data-hz-visualizer', '1');
      // Anchored 22px from bottom so the green border strip (3px + breathing
      // room) never overlaps the visualizer chrome, and vice versa.
      container.style.cssText = "position:fixed;bottom:22px;left:22px;z-index:2147483645;background:rgba(15,17,21,0.88);padding:8px 12px;border-radius:10px;display:flex;flex-direction:row;gap:10px;align-items:center;pointer-events:none;font:600 11px 'HzFont',-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',sans-serif;color:rgba(255,255,255,0.92);letter-spacing:.05em;border:1px solid rgba(255,255,255,0.08);box-shadow:0 4px 16px rgba(0,0,0,0.35)";

      const label = document.createElement('div');
      label.style.cssText = "font-size:10px;letter-spacing:.14em;min-width:52px;text-align:left";
      container.appendChild(label);

      const canvas = document.createElement('canvas');
      canvas.width = 140;
      canvas.height = 28;
      canvas.style.cssText = "display:block";
      container.appendChild(canvas);

      const readout = document.createElement('div');
      readout.style.cssText = "font-size:10px;font-variant-numeric:tabular-nums;opacity:.7;min-width:52px;text-align:right";
      readout.textContent = '- -';
      container.appendChild(readout);

      const ctx = canvas.getContext('2d');

      function setState(state) {
        // OK | SILENT | BLOCKED | NA
        if (state === 'OK') {
          label.textContent = 'MIC OK';
          label.style.color = 'rgba(34,197,94,0.95)';
          container.style.borderColor = 'rgba(34,197,94,0.35)';
        } else if (state === 'SILENT') {
          label.textContent = 'MIC SILENT';
          label.style.color = 'rgba(245,158,11,0.95)';
          container.style.borderColor = 'rgba(245,158,11,0.35)';
        } else if (state === 'BLOCKED') {
          label.textContent = 'MIC BLOCKED';
          label.style.color = 'rgba(239,68,68,0.95)';
          container.style.borderColor = 'rgba(239,68,68,0.35)';
        } else {
          label.textContent = 'MIC N/A';
          label.style.color = 'rgba(255,255,255,0.55)';
          container.style.borderColor = 'rgba(255,255,255,0.08)';
        }
      }

      function drawEmpty() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const bins = 16;
        const barW = (canvas.width - (bins - 1) * 2) / bins;
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        for (let i = 0; i < bins; i++) {
          const x = i * (barW + 2);
          ctx.fillRect(x, canvas.height - 2, barW, 2);
        }
      }

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setState('NA');
          drawEmpty();
          console.log('[hz] visualizer: getUserMedia not available');
          return container;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) {
          setState('NA');
          drawEmpty();
          console.log('[hz] visualizer: AudioContext not available');
          return container;
        }
        const audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.4;
        source.connect(analyser);

        const bins = 16;
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const timeData = new Uint8Array(analyser.fftSize);

        let silentFrames = 0;
        const SILENT_FRAME_THRESHOLD = 36; // ~0.6s at 60fps - fast feedback
        let currentState = 'SILENT';
        setState('SILENT');

        function draw() {
          if (!document.body.contains(container)) return;
          analyser.getByteFrequencyData(freqData);
          analyser.getByteTimeDomainData(timeData);

          // RMS from time-domain for accurate amplitude
          let sumSquares = 0;
          for (let i = 0; i < timeData.length; i++) {
            const v = (timeData[i] - 128) / 128;
            sumSquares += v * v;
          }
          const rms = Math.sqrt(sumSquares / timeData.length);
          const db = rms > 0.0001 ? 20 * Math.log10(rms) : -80;

          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const barW = (canvas.width - (bins - 1) * 2) / bins;
          let peak = 0;
          for (let i = 0; i < bins; i++) {
            const idx = Math.floor((i / bins) * freqData.length);
            const v = freqData[idx] / 255;
            if (v > peak) peak = v;
            // Minimum 2px baseline so the "shape" is always visible
            const h = Math.max(2, v * canvas.height);
            const x = i * (barW + 2);
            const y = canvas.height - h;
            const alpha = 0.4 + v * 0.6;
            ctx.fillStyle = v > 0.05
              ? 'rgba(34,197,94,' + alpha.toFixed(2) + ')'
              : 'rgba(255,255,255,0.18)';
            ctx.fillRect(x, y, barW, h);
          }

          // State + readout
          if (rms < 0.005) {
            silentFrames += 1;
          } else {
            silentFrames = 0;
          }
          const nextState = silentFrames > SILENT_FRAME_THRESHOLD ? 'SILENT' : 'OK';
          if (nextState !== currentState) {
            currentState = nextState;
            setState(nextState);
          }
          readout.textContent = currentState === 'OK'
            ? db.toFixed(0) + ' dB'
            : '- - -';

          requestAnimationFrame(draw);
        }
        requestAnimationFrame(draw);
        console.log('[hz] visualizer attached, mic stream live');
        return container;
      } catch (err) {
        setState('BLOCKED');
        drawEmpty();
        console.log('[hz] visualizer: mic blocked - ' + (err && err.message ? err.message : String(err)));
        return container;
      }
    }

    // ------ Start-recording modal (full-viewport, first-page-only) ------
    function buildModal() {
      const backdrop = document.createElement('div');
      backdrop.setAttribute('data-hz-modal', '1');
      backdrop.style.cssText = "position:fixed;inset:0;z-index:2147483646;background:rgba(15,17,21,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;pointer-events:auto;font-family:'HzFont',-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',sans-serif;animation:hzFadeIn .3s ease-out";

      const modal = document.createElement('div');
      modal.style.cssText = "background:#ffffff;color:#0f1111;border-radius:16px;padding:40px 44px 36px;max-width:624px;width:90%;box-shadow:0 24px 64px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.08);letter-spacing:-.005em";

      const eyebrow = document.createElement('div');
      eyebrow.textContent = '▚▙▚ Humorphizer walkthrough';
      eyebrow.style.cssText = "font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#22c55e;margin-bottom:12px";

      const title = document.createElement('h1');
      title.textContent = "Ready when you are.";
      title.style.cssText = "font-size:28px;font-weight:700;line-height:1.15;margin:0 0 10px;color:#0f1111";

      const sub = document.createElement('p');
      sub.textContent = "I'll observe while you drive. Recording starts when you click Start recording.";
      sub.style.cssText = "font-size:15px;line-height:1.5;color:#333e48;margin:0 0 24px";

      const listWrap = document.createElement('div');
      listWrap.style.cssText = "margin:0 0 28px;border-top:1px solid #eaeded";

      const items = [
        ['Narrate out loud', 'Say what you were trying to build and why. Your voice is transcribed locally and aligned to the trace.'],
        ['Hover without clicking', 'Pause over 800ms on any AI-emitting element to log a hesitation. Move away without clicking.'],
        ['Shift + drag a lasso', 'Draw a rectangle around anything you want to flag verbally, then say what caught your eye.']
      ];
      for (const [heading, body] of items) {
        const row = document.createElement('div');
        row.style.cssText = "padding:14px 0;border-bottom:1px solid #eaeded;display:flex;gap:14px;align-items:flex-start";
        const dot = document.createElement('div');
        dot.style.cssText = "width:6px;height:6px;background:#ff9900;border-radius:50%;margin-top:8px;flex:0 0 auto";
        const text = document.createElement('div');
        const h = document.createElement('div');
        h.textContent = heading;
        h.style.cssText = "font-weight:700;font-size:14px;color:#0f1111;margin-bottom:2px";
        const p = document.createElement('div');
        p.textContent = body;
        p.style.cssText = "font-size:13px;line-height:1.5;color:#5a6773";
        text.append(h, p);
        row.append(dot, text);
        listWrap.appendChild(row);
      }

      const btnRow = document.createElement('div');
      btnRow.style.cssText = "display:flex;justify-content:flex-end;align-items:center;gap:12px";

      // There is no Stop button and no banner: a clickable Stop on a small
      // fixed banner would risk misfiring on a demo interaction near it.
      // Closing this browser window is the ONLY stop path. Because that is a
      // real behavior change from "click a visible button" to "know to close
      // the window", Start Recording stays disabled until the user explicitly
      // checks this acknowledgment. An instruction stated once in copy is not
      // the same as a user confirming they read it, and it is easy to miss.
      const ackWrap = document.createElement('label');
      ackWrap.style.cssText = "display:flex;gap:10px;align-items:flex-start;margin:0 0 20px;padding:12px 14px;background:#fff7ec;border:1px solid #ffe0ad;border-radius:10px;cursor:pointer;font-size:13px;line-height:1.5;color:#5a4620";
      const ackCheckbox = document.createElement('input');
      ackCheckbox.type = 'checkbox';
      ackCheckbox.id = 'hz-ack-close-to-stop';
      ackCheckbox.style.cssText = "margin-top:2px;flex:0 0 auto;width:16px;height:16px;accent-color:#ff9900;cursor:pointer";
      const ackText = document.createElement('span');
      ackText.textContent = "I understand: to stop the walkthrough, I close this browser window when I am done recording. There is no Stop button anywhere on screen.";
      ackWrap.append(ackCheckbox, ackText);

      const note = document.createElement('div');
      note.innerHTML = 'Closing this window ends the walkthrough and saves what was captured.';
      note.style.cssText = "font-size:12px;color:#8a95a1;margin-right:auto;white-space:nowrap";

      const startBtn = document.createElement('button');
      startBtn.textContent = 'Start recording';
      startBtn.disabled = true;
      startBtn.style.cssText = "background:#ff9900;color:#0f1111;border:0;padding:12px 24px;border-radius:100px;font-weight:700;font-size:14px;font-family:inherit;cursor:pointer;transition:transform .12s ease-out,background .12s,opacity .12s;box-shadow:0 2px 8px rgba(255,153,0,.35);letter-spacing:.01em;opacity:.45;pointer-events:none;white-space:nowrap;flex:0 0 auto";
      ackCheckbox.onchange = () => {
        startBtn.disabled = !ackCheckbox.checked;
        startBtn.style.opacity = ackCheckbox.checked ? '1' : '.45';
        startBtn.style.pointerEvents = ackCheckbox.checked ? 'auto' : 'none';
      };
      startBtn.onmouseenter = () => { if (!startBtn.disabled) { startBtn.style.background = '#ffa724'; startBtn.style.transform = 'translateY(-1px)'; } };
      startBtn.onmouseleave = () => { if (!startBtn.disabled) { startBtn.style.background = '#ff9900'; startBtn.style.transform = 'translateY(0)'; } };
      startBtn.onclick = () => {
        if (!ackCheckbox.checked) return; // belt-and-suspenders; pointer-events already blocks this
        try { sessionStorage.setItem(HZ_STARTED_KEY, '1'); } catch (_) {}
        // Signal Node side: recording clock starts NOW.
        console.log('[hz-start-clicked]');
        backdrop.style.animation = 'hzFadeOut .25s ease-out forwards';
        setTimeout(async () => {
          backdrop.remove();
          window.__hz_started = true;
          // Attach the green pulsing recording border now that the modal is
          // gone and recording has actually started. No banner is attached
          // here -- the border alone is the
          // in-recording indicator, since it never covers page content.
          const parent = document.documentElement || document.body;
          if (parent && !document.querySelector('[data-hz-border]')) {
            parent.appendChild(buildRecordingBorder());
          }
          // MIC VISUALIZER TEMPORARILY DISABLED:
          // macOS mic permission for the Playwright-bundled Chromium.app is
          // a separate grant from the parent Terminal, and until we settle
          // the getUserMedia flow across permission states + competing mic
          // inputs (BlackHole, Loopback, etc.), the visualizer shows MIC
          // SILENT even when the mic is producing signal -- worse than not
          // showing anything. Re-enable once Chromium.app is granted mic
          // access system-wide and the state machine is verified end-to-end.
          //
          // if (!document.querySelector('[data-hz-visualizer]')) {
          //   buildAudioVisualizer().then(vis => {
          //     const p = document.documentElement || document.body;
          //     if (vis && p) p.appendChild(vis);
          //   });
          // }
        }, 260);
      };

      btnRow.append(note, startBtn);
      modal.append(eyebrow, title, sub, listWrap, ackWrap, btnRow);
      backdrop.appendChild(modal);
      return backdrop;
    }

    // ------ Attach: modal only on first load; border only once recording has
    // actually started ------
    // The modal must be the sole focus of the first screen, so the recording
    // indicator attaches only after the user clicks Start Recording.
    function attachOverlay() {
      const parent = document.documentElement || document.body;
      if (!parent) return false;
      try {
        parent.appendChild(fontStyle);
        let started = false;
        try { started = sessionStorage.getItem(HZ_STARTED_KEY) === '1'; } catch (_) {}
        if (started) {
          window.__hz_started = true;
          parent.appendChild(buildRecordingBorder());
          // MIC visualizer temporarily disabled -- see comment at the primary
          // attach callsite. Re-enable after macOS mic permission for the
          // Playwright Chromium.app is verified.
          // buildAudioVisualizer().then(vis => {
          //   if (vis && parent) parent.appendChild(vis);
          // });
        } else {
          parent.appendChild(buildModal());
        }
        console.log('[hz] overlay attached to ' + parent.tagName + ', started=' + started);
        return true;
      } catch (err) {
        console.log('[hz] overlay attach threw: ' + err.message);
        return false;
      }
    }
    if (!attachOverlay()) {
      document.addEventListener('DOMContentLoaded', () => {
        // Re-check against whichever marker the successful branch would have
        // left (border if recording already started, modal if not).
        if (!document.querySelector('[data-hz-border]') && !document.querySelector('[data-hz-modal]')) attachOverlay();
      }, { once: true });
    }

    // ------ Event listeners (dormant until __hz_started) ------
    // Everything below is a no-op if window.__hz_started is falsy.
    function emit(evt) {
      if (!window.__hz_started) return;
      try { window.__poc_event && window.__poc_event(evt); } catch (_) {}
    }

    const selectorOf = el => {
      if (!el || el === document.body || el === document.documentElement) return null;
      if (el.id) return '#' + el.id;
      const parts = [el.tagName.toLowerCase()];
      if (el.className && typeof el.className === 'string') parts.push('.' + el.className.trim().split(/\\s+/).slice(0, 3).join('.'));
      return parts.join('');
    };
    const rectOf = el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };

    document.addEventListener('click', e => {
      const el = e.target;
      if (!el) return;
      emit({ kind: 'click', t: now(), target: { selector: selectorOf(el), text: (el.textContent || '').trim().slice(0, 80), role: el.getAttribute('role') || el.tagName.toLowerCase(), rect: rectOf(el) } });
    }, true);

    document.addEventListener('focus', e => {
      if (e.target === document || !e.target?.getBoundingClientRect) return;
      emit({ kind: 'focus', t: now(), target: { selector: selectorOf(e.target) } });
    }, true);

    let inputTimer = null;
    document.addEventListener('input', e => {
      clearTimeout(inputTimer);
      inputTimer = setTimeout(() => {
        emit({ kind: 'input', t: now(), target: { selector: selectorOf(e.target), textLength: (e.target.value || '').length } });
      }, 400);
    }, true);

    let scrollTimer = null;
    window.addEventListener('scroll', () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => emit({ kind: 'scroll', t: now(), scrollY: window.scrollY }), 200);
    });

    // Hover-dwell hesitation
    let hoverEl = null, hoverStart = 0;
    const HESITATION_MS = 800;
    const isTrivial = el => !el || el === document.body || el === document.documentElement || el.tagName === 'HTML' || el.tagName === 'BODY';
    document.addEventListener('mouseover', e => {
      if (isTrivial(e.target)) return;
      hoverEl = e.target; hoverStart = now();
    }, true);
    document.addEventListener('mouseout', e => {
      if (e.target === hoverEl && hoverEl && !isTrivial(hoverEl)) {
        const dwell = now() - hoverStart;
        if (dwell >= HESITATION_MS) {
          emit({ kind: 'hesitation', t: hoverStart, dwell_ms: Math.round(dwell), target: { selector: selectorOf(hoverEl), text: (hoverEl.textContent || '').trim().slice(0, 80), className: hoverEl.className || '', rect: rectOf(hoverEl) } });
        }
      }
      hoverEl = null;
    }, true);

    // Cursor sampling
    let lastCursor = { x: 0, y: 0, t: 0 };
    let lastIdleT = now();
    const IDLE_MS = 3000;
    let idleFired = false;
    document.addEventListener('mousemove', e => {
      const cur = now();
      if (cur - lastCursor.t > 200) {
        emit({ kind: 'cursor', t: cur, x: e.clientX, y: e.clientY });
        lastCursor = { x: e.clientX, y: e.clientY, t: cur };
      }
      lastIdleT = cur; idleFired = false;
    });
    setInterval(() => {
      if (!idleFired && now() - lastIdleT > IDLE_MS && window.__hz_started) {
        emit({ kind: 'idle', t: now(), since_ms: Math.round(now() - lastIdleT) });
        idleFired = true;
      }
    }, 1000);

    // Lasso: shift + drag draws a rectangle callout
    let lasso = null;
    document.addEventListener('mousedown', e => {
      if (!e.shiftKey || !window.__hz_started) return;
      e.preventDefault();
      lasso = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY };
      const box = document.createElement('div');
      box.id = 'hz-lasso';
      box.style.cssText = "position:fixed;border:2px dashed #7c3aed;background:rgba(124,58,237,.08);z-index:2147483645;pointer-events:none;border-radius:4px";
      document.body.appendChild(box);
    }, true);
    document.addEventListener('mousemove', e => {
      if (!lasso) return;
      lasso.x1 = e.clientX; lasso.y1 = e.clientY;
      const box = document.getElementById('hz-lasso'); if (!box) return;
      const l = Math.min(lasso.x0, lasso.x1), t = Math.min(lasso.y0, lasso.y1);
      const w = Math.abs(lasso.x1 - lasso.x0), h = Math.abs(lasso.y1 - lasso.y0);
      box.style.left = l + 'px'; box.style.top = t + 'px'; box.style.width = w + 'px'; box.style.height = h + 'px';
    });
    document.addEventListener('mouseup', () => {
      if (!lasso) return;
      const box = document.getElementById('hz-lasso');
      const l = Math.min(lasso.x0, lasso.x1), t = Math.min(lasso.y0, lasso.y1);
      const w = Math.abs(lasso.x1 - lasso.x0), h = Math.abs(lasso.y1 - lasso.y0);
      if (box) box.style.borderStyle = 'solid';
      emit({ kind: 'lasso', t: now(), rect: { x: l, y: t, w, h } });
      setTimeout(() => { if (box) box.remove(); }, 900);
      lasso = null;
    });

    // Affordance census on page-ready (only after recording starts)
    const censusRun = () => {
      if (!window.__hz_started) return;
      const els = document.querySelectorAll('button,a,input,select,textarea,[role="button"],[onclick]');
      const items = Array.from(els).slice(0, 40).map(el => ({
        selector: selectorOf(el), text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 60),
        role: el.getAttribute('role') || el.tagName.toLowerCase(),
        visible: el.offsetWidth > 0 && el.offsetHeight > 0
      }));
      emit({ kind: 'affordance-census', t: now(), items });
      emit({ kind: 'page-ready', t: now(), url: location.href });
    };
    if (document.readyState === 'complete') setTimeout(censusRun, 150);
    else window.addEventListener('load', () => setTimeout(censusRun, 150));

    // If sessionStorage was already set (subsequent page nav), also run census
    // once __hz_started flips to true on the next tick.
    if (window.__hz_started) setTimeout(censusRun, 200);
  } catch (err) {
    console.log('[hz] INJECT_JS threw: ' + (err && err.message ? err.message : String(err)));
    try { window.__poc_event && window.__poc_event({ kind: 'inject-error', t: 0, error: err && err.message ? err.message : String(err) }); } catch (_) {}
  }
})();
`;

// -----------------------------------------------------------------------------
// Artifact directory
// -----------------------------------------------------------------------------

function slugify(input) {
  return input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'walkthrough';
}

// Proactive .gitignore check. Read the project's .gitignore (if present) and
// return an action code describing what the LLM host should nudge the user
// about after the walkthrough completes. Never modifies the file.
//   'ok'                     -> .gitignore exists and already excludes .humorphizer
//   'nudge-missing-entry'    -> .gitignore exists but does NOT exclude .humorphizer
//   'nudge-no-gitignore'     -> project has no .gitignore at all
//   'not-a-git-project'      -> no .git dir or parent .git; skip nudge entirely
function checkGitignoreForHumorphizer(cwd) {
  // Only nudge if this actually looks like a git project. Walking upward from
  // cwd to find a .git dir keeps us honest -- we don't want to lecture users
  // who are running walkthrough from a non-repo directory.
  let dir = cwd;
  let isGitProject = false;
  for (let depth = 0; depth < 10; depth++) {
    if (fs.existsSync(path.join(dir, '.git'))) { isGitProject = true; break; }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  if (!isGitProject) return { action: 'not-a-git-project' };

  const gitignorePath = path.join(cwd, '.gitignore');
  if (!fs.existsSync(gitignorePath)) {
    return { action: 'nudge-no-gitignore', path: gitignorePath };
  }
  const content = fs.readFileSync(gitignorePath, 'utf8');
  // Match either bare '.humorphizer' or '.humorphizer/' as line entries, not
  // as substrings inside a longer path (avoid false positives on things like
  // 'not-.humorphizer' or 'x.humorphizer.log'). Line-anchored, allow optional
  // trailing slash.
  const alreadyIgnored = /^\s*\.humorphizer\/?\s*$/m.test(content);
  if (alreadyIgnored) return { action: 'ok', path: gitignorePath };
  return { action: 'nudge-missing-entry', path: gitignorePath };
}
export { checkGitignoreForHumorphizer };

// -----------------------------------------------------------------------------
// Video-mode helpers
// -----------------------------------------------------------------------------
// Video mode is a completely different pipeline: no Chromium, no browser events,
// no microphone. Just extract the audio track from a user-provided video file
// (local path or direct URL), transcribe it with Whisper, and write a
// walkthrough manifest tagged mode='video'. Downstream critique detects this
// tag and adjusts (no source-scan by default; explicit evidence limits).

function isVideoUrl(input) {
  return typeof input === 'string' && /^https?:\/\//i.test(input);
}

// Stream a URL to a local file, following redirects up to a small cap. Uses
// Node's built-in http/https so no third-party deps.
function downloadFile(url, destPath, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    let redirects = 0;
    let bytesReceived = 0;
    let totalBytes = null;
    let lastReport = Date.now();

    const doGet = (currentUrl) => {
      const mod = currentUrl.startsWith('https:') ? https : http;
      const req = mod.get(currentUrl, { headers: { 'User-Agent': 'humorphizer-walkthrough/0.0.3' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < maxRedirects) {
          redirects += 1;
          res.resume();
          const nextUrl = new URL(res.headers.location, currentUrl).toString();
          return doGet(nextUrl);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} for ${currentUrl}`));
        }
        totalBytes = parseInt(res.headers['content-length'] || '0', 10) || null;
        const file = fs.createWriteStream(destPath);
        res.on('data', (chunk) => {
          bytesReceived += chunk.length;
          const now = Date.now();
          if (now - lastReport > 1500) {
            const mb = (bytesReceived / 1024 / 1024).toFixed(1);
            const pct = totalBytes ? ` (${((bytesReceived / totalBytes) * 100).toFixed(0)}%)` : '';
            process.stdout.write(`\r  Downloaded ${mb} MB${pct}`);
            lastReport = now;
          }
        });
        res.pipe(file);
        file.on('finish', () => {
          process.stdout.write('\r' + ' '.repeat(60) + '\r');
          file.close(() => resolve({ bytes: bytesReceived }));
        });
        file.on('error', (err) => {
          try { fs.unlinkSync(destPath); } catch (_) {}
          reject(err);
        });
      });
      req.on('error', (err) => {
        try { fs.unlinkSync(destPath); } catch (_) {}
        reject(err);
      });
    };

    doGet(url);
  });
}

// Extract the audio track from a video into a 16 kHz mono WAV that matches
// what the live walkthrough mic capture would have produced. Whisper is
// happiest with this format.
function extractAudioFromVideo(videoPath, wavOut, ffmpegPath) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(wavOut), { recursive: true });
    const args = [
      '-y', '-hide_banner', '-loglevel', 'error',
      '-i', videoPath,
      '-vn', '-ac', '1', '-ar', '16000', '-acodec', 'pcm_s16le',
      wavOut
    ];
    const p = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    p.stderr.on('data', d => { stderr += d.toString(); });
    p.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg audio extract exit ${code}: ${stderr.slice(-400)}`)));
    p.on('error', reject);
  });
}

// Sample frames from a video at a fixed interval. Uses ffmpeg's fps= filter,
// which gives one frame every N seconds guaranteed. Writes into
// <artifactDir>/screenshots/ using the same filename convention live-mode
// screenshots use, so downstream critique can consume them uniformly.
// Returns an array of screenshot metadata objects.
async function extractVideoFramesAtInterval(videoPath, artifactDir, intervalSec, ffmpegPath) {
  const framesDir = path.join(artifactDir, 'screenshots');
  fs.mkdirSync(framesDir, { recursive: true });
  const tempPattern = videoFrameTempPattern(artifactDir);
  const args = [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', videoPath,
    '-vf', `fps=1/${intervalSec}`,
    '-q:v', '3',
    tempPattern
  ];
  await new Promise((resolve, reject) => {
    const p = spawn(ffmpegPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    p.stderr.on('data', d => { stderr += d.toString(); });
    p.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg frame extract exit ${code}: ${stderr.slice(-400)}`)));
    p.on('error', reject);
  });
  return finalizeVideoFrames(artifactDir, intervalSec);
}

// The temp pattern is shared with analyze-video.mjs, which can write
// the same frames during its transcode pass (one source decode instead of two).
function videoFrameTempPattern(artifactDir) {
  const framesDir = path.join(artifactDir, 'screenshots');
  fs.mkdirSync(framesDir, { recursive: true });
  return path.join(framesDir, '_hz_tmp_%03d.jpg');
}

function finalizeVideoFrames(artifactDir, intervalSec) {
  const framesDir = path.join(artifactDir, 'screenshots');
  // Rename tmp files into the same convention live walkthroughs use.
  // ffmpeg writes _hz_tmp_001.jpg for the frame at 0s, _hz_tmp_002.jpg for
  // the frame at intervalSec, etc. First frame is roughly t=0.
  const tmpFiles = fs.readdirSync(framesDir)
    .filter(f => f.startsWith('_hz_tmp_') && f.endsWith('.jpg'))
    .sort();
  const screenshots = [];
  for (let i = 0; i < tmpFiles.length; i++) {
    const n = i + 1;
    const timestampSec = i * intervalSec;
    const label = `video_frame_${timestampSec}s`;
    const newBaseName = `${String(n).padStart(3, '0')}__frame_${timestampSec}s.jpg`;
    fs.renameSync(path.join(framesDir, tmpFiles[i]), path.join(framesDir, newBaseName));
    screenshots.push({
      n,
      label,
      path: path.join('screenshots', newBaseName),
      at: timestampSec * 1000,
      source: 'video-sample'
    });
  }
  return screenshots;
}

// Read the duration of a media file from ffmpeg's stderr banner. Best-effort
// (some containers don't report cleanly); returns null on failure. Used only
// for the summary line, not correctness.
function readMediaDurationSeconds(mediaPath, ffmpegPath) {
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-i', mediaPath], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const stderr = r.stderr || '';
  const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+\.\d+)/);
  if (!m) return null;
  return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseFloat(m[3]);
}

// Main video-mode entry point. No Chromium, no modal, no browser events.
async function processVideoWalkthrough(videoInput, cliOpts) {
  console.log(voice('\nHumorphizer walkthrough (video mode).'));
  console.log(voice(`  Source: ${videoInput}\n`));

  // Prereq gate: video mode needs ffmpeg (audio extract + normalize) and
  // whisper (transcribe). It does NOT need Playwright or Chromium. Skip
  // doctor's full-prereq-list gate; do a targeted check here.
  const ff = findFfmpeg();
  if (!ff) {
    console.error(voice("  ffmpeg not found. Video mode needs ffmpeg to extract the audio track."));
    console.error(voice("  Install with `/humorphizer doctor --install`, or manually:"));
    console.error('    macOS: brew install ffmpeg');
    console.error('    Linux: sudo apt install ffmpeg  (or your distro equivalent)');
    process.exit(4);
  }
  // Whisper checked later, alongside amplitude analysis. Missing whisper is
  // NOT a hard fail in video mode -- we can still write the artifact with
  // just video + audio, transcript is optional.

  // Resolve source. URL vs local file.
  const isUrl = isVideoUrl(videoInput);
  let sourceLocalPath = null;
  let originalName = null;

  if (isUrl) {
    try {
      originalName = path.basename(new URL(videoInput).pathname) || 'video';
    } catch (_) {
      originalName = 'video';
    }
  } else {
    sourceLocalPath = path.resolve(videoInput);
    if (!fs.existsSync(sourceLocalPath)) {
      console.error(voice(`  Video file not found: ${sourceLocalPath}`));
      process.exit(6);
    }
    if (!fs.statSync(sourceLocalPath).isFile()) {
      console.error(voice(`  Not a file: ${sourceLocalPath}`));
      process.exit(6);
    }
    originalName = path.basename(sourceLocalPath);
  }

  // Artifact directory
  const slugBase = cliOpts.name || slugify(path.basename(originalName, path.extname(originalName))) || 'video-walkthrough';
  const artifactDir = initArtifactDir(slugBase);
  const videoOutPath = path.join(artifactDir, 'video', 'walkthrough' + (path.extname(originalName) || '.mp4'));
  const wavPath = path.join(artifactDir, 'audio', 'mic.wav');

  console.log(voice(`  Artifact dir: ${artifactDir}\n`));

  const startedAt = Date.now();

  // Wire the emergency-flush state so a Ctrl+C during the ffmpeg/whisper pass
  // still writes a partial manifest.
  emergencyState.artifactDir = artifactDir;
  emergencyState.startedAt = startedAt;
  emergencyState.targetUrl = videoInput;
  emergencyState.trace = [];
  emergencyState.screenshots = [];

  // 1. Get the video into the artifact dir (download or copy).
  if (isUrl) {
    console.log(voice('  Downloading video...'));
    try {
      const dl = await downloadFile(videoInput, videoOutPath);
      console.log(voice(`  Downloaded ${(dl.bytes / 1024 / 1024).toFixed(1)} MB`));
    } catch (err) {
      console.error(voice(`  Video download failed: ${err.message}`));
      process.exit(7);
    }
  } else {
    console.log(voice('  Copying video into artifact...'));
    fs.copyFileSync(sourceLocalPath, videoOutPath);
    console.log(voice(`  Copied ${(fs.statSync(videoOutPath).size / 1024 / 1024).toFixed(1)} MB`));
  }

  // 2. Report duration (informational, not enforced).
  const durationSec = readMediaDurationSeconds(videoOutPath, ff);
  if (durationSec != null) {
    console.log(voice(`  Video duration: ${durationSec.toFixed(1)}s`));
  }

  // 3-5c. Evidence prep, run CONCURRENTLY.
  //
  // Dependency graph: audio extract -> amplitude -> Whisper is one chain;
  // frame sampling and the video-intelligence analyzer (VP9 proxy + OCR) each
  // only need the video file. All three start at once and only
  // buildContext/buildEvidence (which need both the transcript and the
  // analyzer rows) wait for everything. Outputs are byte-for-byte the same
  // files a sequential pipeline would write.
  //
  // 2s interval matches the Playwright analyzer seek loop (same timestamps
  // => shared provenance IDs).
  const FRAME_INTERVAL_SEC = 2;
  const timings = {};
  const timed = async (key, fn) => {
    const t0 = Date.now();
    try { return await fn(); } finally { timings[key] = Date.now() - t0; }
  };
  const prepStartedAt = Date.now();

  let videoScreenshots = [];
  let audioAmp = null;
  let transcript = null;
  let hasAudio = false;
  let analysisResult = { skipped: true, reason: 'not-attempted' };
  let contextSummary = null;

  // 5-pre. Content-addressed cache: same video bytes + same skill
  // version => restore the frames, OCR, transcript and context files.
  const { cacheEnabled, sha256File: hashVideo, cacheKey, restoreFromCache, writeToCache } = await import('./walkthrough-cache.mjs');
  let cacheInfo = { enabled: cacheEnabled(cliOpts), hit: false, key: null };
  if (cacheInfo.enabled) {
    try {
      cacheInfo.key = cacheKey(await timed("hash", () => hashVideo(videoOutPath)), SKILL_VERSION);
      const meta = restoreFromCache(cacheInfo.key, artifactDir);
      if (meta) {
        cacheInfo.hit = true;
        videoScreenshots = meta.videoScreenshots || [];
        audioAmp = meta.audioAmp || null;
        transcript = meta.transcript || null;
        analysisResult = { ...(meta.analysisResult || {}), analysis_dir: path.join(artifactDir, 'analysis') };
        contextSummary = meta.contextSummary || null;
        console.log(voice('  Reusing cached evidence for this exact video (same bytes, same skill version).'));
        console.log(dim('    Frames, OCR, motion and transcript restored. Pass --no-cache to recompute.'));
        // The WAV is not cached (critique never reads it); re-extract it so the
        // artifact stays complete. ~1s.
        try { await extractAudioFromVideo(videoOutPath, wavPath, ff); } catch (_) {}
        hasAudio = fs.existsSync(wavPath) && fs.statSync(wavPath).size > 44;
        console.log(voice(`  Extracted ${videoScreenshots.length} frames`));
        if (transcript?.segments?.length) console.log(voice(`  Transcript: ${transcript.segments.length} segments`));
      }
    } catch (err) {
      console.warn(dim(`    cache lookup skipped: ${err.message}`));
    }
  }

  if (!cacheInfo.hit) {
    // Chain A: audio -> amplitude -> Whisper
    const audioTask = timed('audio_and_transcript', async () => {
      console.log(voice('  Extracting audio track...'));
      try {
        await extractAudioFromVideo(videoOutPath, wavPath, ff);
      } catch (err) {
        console.error(voice(`  Audio extraction failed: ${err.message}`));
        console.error(voice('  The video may have no audio track. Continuing without transcript.'));
      }
      hasAudio = fs.existsSync(wavPath) && fs.statSync(wavPath).size > 44; // >WAV header
      if (!hasAudio) {
        console.warn(voice('  No audio track present in video. Transcript skipped.'));
        return;
      }
      audioAmp = analyzeWavAmplitude(wavPath, ff);
      console.log(voice(`  Audio: mean=${audioAmp.mean_dB} dB max=${audioAmp.max_dB} dB${audioAmp.silent ? '  (silent!)' : ''}`));
      if (audioAmp.silent) {
        console.warn(voice('  Audio is silent. Transcript skipped.'));
        return;
      }
      const whisper = findWhisper();
      if (!whisper) {
        console.warn(voice('  Whisper not found. Transcript skipped.'));
        console.warn(dim('    Install: brew install whisper-cpp (macOS) or manual build (Linux)'));
        return;
      }
      console.log(voice('  Transcribing with Whisper...'));
      try {
        transcript = await transcribe(wavPath, whisper, path.join(artifactDir, 'audio'));
        if (transcript?.segments?.length) {
          console.log(voice(`  Transcript: ${transcript.segments.length} segments`));
        } else {
          console.warn(voice('  Whisper returned no segments.'));
        }
      } catch (err) {
        console.error(voice(`  Transcription failed: ${err.message}`));
      }
    });

    // Chain B: sample frames so the critique has VISUAL evidence. Frames go
    // into screenshots/ using the live-walkthrough convention. When the
    // analyzer's VP9 transcode runs, it writes these JPEGs in the same ffmpeg
    // pass (one decode of the source); if it can't (no Playwright, webm input,
    // transcode failure), this chain falls back to the standalone extractor.
    let framesSignal;
    const framesWrittenByAnalyzer = new Promise(r => { framesSignal = r; });
    const framesTask = timed('frames', async () => {
      console.log(voice(`  Sampling video frames every ${FRAME_INTERVAL_SEC}s...`));
      try {
        if (await framesWrittenByAnalyzer) {
          videoScreenshots = finalizeVideoFrames(artifactDir, FRAME_INTERVAL_SEC);
        } else {
          videoScreenshots = await extractVideoFramesAtInterval(videoOutPath, artifactDir, FRAME_INTERVAL_SEC, ff);
        }
        console.log(voice(`  Extracted ${videoScreenshots.length} frames`));
      } catch (err) {
        console.warn(voice(`  Frame sampling failed: ${err.message}`));
        console.warn(voice('  Continuing without visual samples. Critique will be transcript-only.'));
      }
    });

    // Chain C: video intelligence analysis (motion / colors / OCR) in
    // headless Chromium. Fails gracefully; the manifest reports what landed.
    const analyzeTask = timed('analyze', async () => {
      try {
        const { analyzeVideo } = await import('./analyze-video.mjs');
        console.log(voice('  Running video intelligence analysis (motion / colors / OCR)...'));
        analysisResult = await analyzeVideo(artifactDir, {
          ffmpegPath: ff,
          videoPath: videoOutPath,
          durationSec: durationSec || 0,
          frameIntervalSec: FRAME_INTERVAL_SEC,
          jpegPattern: videoFrameTempPattern(artifactDir),
          onFramesWritten: ok => framesSignal(ok)
        });
      } catch (err) {
        console.warn(voice(`  Video intelligence analysis error: ${err.message}`));
        console.warn(dim(err.stack || ''));
        analysisResult = { skipped: true, reason: 'exception', error: err.message };
      } finally {
        framesSignal(false); // no-op if the analyzer already signalled
      }
    });

    await Promise.all([audioTask, framesTask, analyzeTask]);
  }

  // 5. Build the trace as speech-only events. Downstream critique reads this
  // like any other trace but sees no clicks/hesitations/lassos.
  const trace = (transcript?.segments || []).map(s => ({
    kind: 'speech',
    text: s.text,
    source: 'whisper',
    t: Math.max(0, Math.round(s.t_start * 1000)),
    t_end: Math.max(0, Math.round(s.t_end * 1000))
  }));
  if (!cacheInfo.hit) {
    fs.writeFileSync(path.join(artifactDir, 'trace.json'), JSON.stringify(trace, null, 2));
    // screenshots.json is needed by frame-dedupe; written again below.
    fs.writeFileSync(path.join(artifactDir, 'screenshots.json'), JSON.stringify(videoScreenshots, null, 2));
  }

  // 5c. context.md (prose digest).
  if (!cacheInfo.hit) {
    if (!analysisResult.skipped) {
      console.log(voice(`  Analysis: ${analysisResult.frames_analyzed} frames, ${analysisResult.scenes_detected} motion events, OCR ${analysisResult.ocr_enabled ? 'on' : 'off'}${analysisResult.ocr_enabled ? ` (${analysisResult.ocr_frames_with_text} frames with text)` : ''}`));
      console.log(voice('  Building analysis/context.md + analysis/frames.html...'));
      try {
        const { buildContext } = await import('./context-builder.mjs');
        const { dedupeFrames } = await import('./frame-dedupe.mjs');
        await timed('dedupe', () => dedupeFrames(artifactDir, ff, videoScreenshots));
        contextSummary = buildContext(artifactDir);
        console.log(voice('  Context artifact ready.'));
      } catch (err) {
        console.warn(voice(`  Context build error: ${err.message}`));
      }
    } else {
      console.log(voice(`  Video intelligence analysis skipped (${analysisResult.reason || 'unknown'}). Motion / OCR data will be absent from critique.`));
    }
  }
  timings.prep_total = Date.now() - prepStartedAt;

  // 5c2. Vision pass: describe the key frames in isolated calls that see only
  // the frames (never the narration), writing analysis/visual-notes.md, so the
  // critique reads visual evidence the narration could not shape. A cache hit
  // restores the notes and this is a no-op.
  let visionResult = { skipped: 'no frames' };
  if (videoScreenshots.length > 0) {
    console.log(voice('  Vision pass: describing key frames (isolated from the narration)...'));
    try {
      const { visionPass } = await import('./vision-pass.mjs');
      visionResult = await timed('vision', () => visionPass(artifactDir));
      if (visionResult.skipped) console.log(voice(`  Vision pass skipped: ${visionResult.skipped}`));
      else console.log(voice(`  Visual notes ready: ${visionResult.frames}/${visionResult.total} frames via ${visionResult.cli} (${visionResult.model}).`));
    } catch (err) {
      visionResult = { skipped: `failed: ${err.message}` };
      console.warn(voice(`  Vision pass failed: ${err.message}`));
    }
  }

  // 5d. Store in the cache only when every stage produced its full output.
  const transcriptComplete = !!transcript?.segments?.length || !hasAudio || !!audioAmp?.silent;
  if (cacheInfo.enabled && !cacheInfo.hit && cacheInfo.key && !analysisResult.skipped && analysisResult.ocr_enabled
      && contextSummary && videoScreenshots.length > 0 && transcriptComplete) {
    const { analysis_dir, ...analysisForCache } = analysisResult;
    cacheInfo.stored = writeToCache(cacheInfo.key, artifactDir, {
      videoScreenshots, audioAmp, transcript, analysisResult: analysisForCache, contextSummary
    });
  }

  // 6. Manifest.
  const endedAt = Date.now();
  const manifest = {
    skill: 'humorphizer',
    version: SKILL_VERSION,
    mode: 'video',
    started_at: new Date(startedAt).toISOString(),
    ended_at: new Date(endedAt).toISOString(),
    duration_ms: durationSec != null ? Math.round(durationSec * 1000) : (endedAt - startedAt),
    stop_reason: 'video-processed',
    target_url: null,
    source_video: videoInput,
    source_type: isUrl ? 'url' : 'local-file',
    artifact_dir: artifactDir,
    video: {
      mp4: path.relative(artifactDir, videoOutPath),
      webm: null,
      original_name: originalName
    },
    audio: {
      wav: hasAudio ? path.relative(artifactDir, wavPath) : null,
      size_bytes: hasAudio ? fs.statSync(wavPath).size : null,
      device: 'video-source (audio track extracted from video)',
      mic_start_offset_ms: 0,
      amplitude: audioAmp ? { mean_dB: audioAmp.mean_dB, max_dB: audioAmp.max_dB, silent: audioAmp.silent } : null,
      transcript: transcript ? path.join('audio', 'transcript.json') : null,
      transcript_engine: transcript?.variant ?? null,
      segment_count: transcript?.segments?.length ?? 0,
      language: transcript?.language ?? null,
      enriched_events: { hesitation: 0, click: 0, lasso: 0 }
    },
    stats: {
      total_events: trace.length,
      screenshots: videoScreenshots.length,
      routes_visited: [],
      clicks: 0,
      hesitations: 0,
      lassos: 0,
      idle_events: 0,
      network_requests: 0,
      silent_affordances: 0,
      speech_segments: transcript?.segments?.length ?? 0
    },
    silent_affordances: [],
    video_mode_notes: {
      behavioral_signals_captured: false,
      dom_events_captured: false,
      cursor_captured: false,
      hesitations_captured: false,
      lassos_captured: false,
      silent_affordance_census_captured: false,
      screenshots_captured: videoScreenshots.length > 0,
      screenshot_sampling_interval_sec: videoScreenshots.length > 0 ? FRAME_INTERVAL_SEC : null,
      critique_should_parse_source_by_default: false,
      video_intelligence: {
        attempted: true,
        skipped: !!analysisResult.skipped,
        skip_reason: analysisResult.skipped ? analysisResult.reason : null,
        frames_analyzed: analysisResult.frames_analyzed || 0,
        ocr_enabled: !!analysisResult.ocr_enabled,
        ocr_frames_with_text: analysisResult.ocr_frames_with_text || 0,
        scenes_detected: analysisResult.scenes_detected || 0,
        frames_jsonl: analysisResult.frames_jsonl || null,
        scenes_json: analysisResult.scenes_json || null,
        context_md: contextSummary ? 'analysis/context.md' : null,
        frames_html: contextSummary ? 'analysis/frames.html' : null,
        flagged_frames: contextSummary ? contextSummary.flagged_frames : null,
        elapsed_ms: analysisResult.elapsed_ms || null,
      },
      prep: {
        concurrent: true,
        cache_hit: cacheInfo.hit,
        cache_stored: !!cacheInfo.stored,
        timings_ms: timings
      },
      note: "This is a video-mode artifact. No browser events, cursor telemetry, hesitations, clicks, lassos, or silent-affordance census were captured; there was no live DOM to observe. Critique operates on the transcript AND the sampled video frames (every " + FRAME_INTERVAL_SEC + "s). Additionally, if `analysis/context.md` is present, critique MUST read it FIRST as the machine-observed signal layer (motion events, OCR text, adversarial flags, dominant colors) and cite `frame_NNN` / OCR text / motion events as provenance for findings. Findings MAY cite specific frames by timestamp (`screenshots/NNN__frame_Ns.jpg`). The video and any codebase in the current working directory are decoupled -- do NOT scan source code unless the user explicitly passes /humorphizer critique --project <path-to-repo>."
    }
  };

  fs.writeFileSync(path.join(artifactDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  // trace.json was written earlier (step 5b) so context-builder could read it.
  fs.writeFileSync(path.join(artifactDir, 'screenshots.json'), JSON.stringify(videoScreenshots, null, 2));

  // 7. Summary.
  console.log('');
  console.log(voice('===================== video walkthrough summary ====================='));
  console.log(voice(`mode:                  video`));
  console.log(voice(`source:                ${videoInput}`));
  if (durationSec != null) console.log(voice(`video duration:        ${durationSec.toFixed(1)}s`));
  console.log(voice(`speech segments:       ${transcript?.segments?.length ?? 0}`));
  console.log(voice(`sampled frames:        ${videoScreenshots.length} (every ${FRAME_INTERVAL_SEC}s)`));
  if (!analysisResult.skipped) {
    console.log(voice(`video intelligence:    ${analysisResult.frames_analyzed} frames analyzed, ${analysisResult.scenes_detected} motion events, OCR ${analysisResult.ocr_enabled ? 'on (' + analysisResult.ocr_frames_with_text + ' with text)' : 'off'}`));
    if (contextSummary && contextSummary.flagged_frames > 0) {
      console.log(voice(`adversarial flags:     ${contextSummary.flagged_frames} frames`));
    }
    console.log(voice(`context artifact:      analysis/context.md  (open analysis/frames.html to eyeball)`));
  } else {
    console.log(voice(`video intelligence:    skipped (${analysisResult.reason || 'unknown'})`));
  }
  console.log(voice(`visual notes:          ${visionResult.skipped === 'exists' ? 'analysis/visual-notes.md (from cache)' : visionResult.skipped ? 'none (' + visionResult.skipped + ')' : 'analysis/visual-notes.md (' + visionResult.frames + ' frames)'}`));
  console.log(voice(`behavioral events:     0 (video mode -- no DOM to observe)`));
  console.log(voice(`artifact dir:          ${artifactDir}`));
  console.log(voice('======================================================================\n'));
  console.log(voice("Video-mode artifact written. If you run /humorphizer critique next, it will"));
  console.log(voice("critique from the transcript AND the sampled frames. Pass --project <path-to-repo>"));
  console.log(voice("to include a source-code scan against a specific codebase."));

  // 8. Gitignore nudge (same behavior as live mode).
  const gitignoreNudge = checkGitignoreForHumorphizer(process.cwd());
  if (gitignoreNudge.action === 'nudge-missing-entry') {
    console.log('');
    console.log(voice("Heads up: this project's .gitignore doesn't exclude .humorphizer/."));
    console.log(voice(`  Suggested addition to ${gitignoreNudge.path}:`));
    console.log('');
    console.log('    # Humorphizer skill artifacts');
    console.log('    .humorphizer/');
    console.log('');
  } else if (gitignoreNudge.action === 'nudge-no-gitignore') {
    console.log('');
    console.log(voice("Heads up: this directory has no .gitignore. If it becomes a git project,"));
    console.log(voice('  the .humorphizer/ directory will pollute the repo (video, audio, transcripts).'));
    console.log('');
  }
}

export { isVideoUrl, downloadFile, extractAudioFromVideo, extractVideoFramesAtInterval, processVideoWalkthrough };

function initArtifactDir(name) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(process.cwd(), '.humorphizer', 'walkthroughs', `${stamp}__${name}`);
  fs.mkdirSync(path.join(dir, 'screenshots'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'video'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'audio'), { recursive: true });
  return dir;
}

// -----------------------------------------------------------------------------
// Dev-server auto-detect and auto-start (with localhost fallback)
// -----------------------------------------------------------------------------

const COMMON_DEV_PORTS = [5173, 5174, 5175, 5199, 3000, 3001, 3002, 4000, 4321, 5000, 8000, 8080, 8888];

// Probe a URL for HTTP 200 with a short timeout. Used to select between
// http://localhost:PORT vs http://127.0.0.1:PORT. Vite's default binding is
// localhost only, so 127.0.0.1 returns connection-refused (000) even though
// lsof reports the port as listening.
function probeUrl(url, timeoutMs = 800) {
  return new Promise((resolve) => {
    let done = false;
    const done1 = (ok) => { if (!done) { done = true; resolve(ok); } };
    try {
      const req = http.get(url, { timeout: timeoutMs }, (res) => {
        // Any 2xx/3xx = server is responding. 4xx/5xx also = server responding
        // (just doesn't like our request). Only connection errors mean not-there.
        done1(res.statusCode < 500);
        res.resume(); // drain
      });
      req.on('error', () => done1(false));
      req.on('timeout', () => { req.destroy(); done1(false); });
    } catch (_) {
      done1(false);
    }
  });
}

async function detectRunningDevServer() {
  // Try lsof first (works on macOS + Linux).
  const lsof = spawnSync('lsof',
    ['-iTCP', '-sTCP:LISTEN', '-P', '-n', ...COMMON_DEV_PORTS.flatMap(p => ['-i', `:${p}`])],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
  );
  const listening = new Set();
  if (lsof.stdout) {
    for (const line of lsof.stdout.split('\n')) {
      const m = line.match(/(?:127\.0\.0\.1|localhost|\*|\[::\]):(\d+)/);
      if (m) {
        const port = parseInt(m[1], 10);
        if (COMMON_DEV_PORTS.includes(port)) listening.add(port);
      }
    }
  }
  // For each listening port, probe BOTH localhost and 127.0.0.1 and return
  // whichever answers first. Vite binds to localhost only; other servers may
  // bind to 127.0.0.1 only or both. Prefer localhost when both work (the
  // dev server printed it, so the assets and CORS are set up for that host).
  const found = [];
  for (const port of listening) {
    const localhostUrl = `http://localhost:${port}`;
    const loopbackUrl = `http://127.0.0.1:${port}`;
    const [localhostOk, loopbackOk] = await Promise.all([
      probeUrl(localhostUrl),
      probeUrl(loopbackUrl)
    ]);
    if (localhostOk) found.push(localhostUrl);
    else if (loopbackOk) found.push(loopbackUrl);
  }
  return found;
}

function detectFramework(projectDir) {
  const pkgPath = path.join(projectDir, 'package.json');
  if (!fs.existsSync(pkgPath)) return null;
  let pkg;
  try { pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); }
  catch { return null; }
  const scripts = pkg.scripts || {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  let script = null;
  if (scripts.dev) script = 'dev';
  else if (scripts.start) script = 'start';
  else if (scripts.serve) script = 'serve';
  if (!script) return null;
  let framework = 'unknown';
  let defaultPort = null;
  if (deps.vite || /vite/.test(scripts[script] || '')) { framework = 'vite'; defaultPort = 5173; }
  else if (deps.next) { framework = 'next'; defaultPort = 3000; }
  else if (deps.astro) { framework = 'astro'; defaultPort = 4321; }
  else if (deps['@remix-run/dev']) { framework = 'remix'; defaultPort = 3000; }
  else if (deps.gatsby) { framework = 'gatsby'; defaultPort = 8000; }
  else if (deps['react-scripts']) { framework = 'cra'; defaultPort = 3000; }
  else if (deps['vue-cli-service']) { framework = 'vue-cli'; defaultPort = 8080; }
  return { framework, script, defaultPort, pkg };
}

async function startDevServer(projectDir, framework) {
  return new Promise((resolve) => {
    const proc = spawn('npm', ['run', framework.script], {
      cwd: projectDir,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, BROWSER: 'none', OPEN: 'false' }
    });
    let stdout = '', stderr = '', detectedUrl = null;
    let resolved = false;
    const done = (result) => { if (!resolved) { resolved = true; resolve(result); } };

    const scanForUrl = (chunk) => {
      const m = chunk.match(/https?:\/\/(localhost|127\.0\.0\.1|\[::\]):(\d+)(\/?[^\s]*)?/);
      if (m) {
        const host = m[1] === '[::]' ? '127.0.0.1' : m[1];
        detectedUrl = `http://${host}:${m[2]}`;
        done({ ok: true, url: detectedUrl, proc, framework: framework.framework });
      }
    };
    proc.stdout.on('data', (d) => { const s = d.toString(); stdout += s; scanForUrl(s); });
    proc.stderr.on('data', (d) => { const s = d.toString(); stderr += s; scanForUrl(s); });
    proc.on('error', (err) => done({ ok: false, error: `spawn failed: ${err.message}` }));
    proc.on('exit', (code) => {
      if (!resolved) done({ ok: false, error: `dev server exited (code ${code}) before ready. stderr tail: ${stderr.slice(-400)}` });
    });

    const pollInterval = setInterval(async () => {
      if (resolved) { clearInterval(pollInterval); return; }
      const running = await detectRunningDevServer();
      if (running.length > 0) {
        clearInterval(pollInterval);
        done({ ok: true, url: running[0], proc, framework: framework.framework });
      }
    }, 1000);

    setTimeout(() => {
      if (!resolved) {
        clearInterval(pollInterval);
        try { proc.kill('SIGTERM'); } catch (_) {}
        done({ ok: false, error: `dev server did not become ready within 45s. stderr tail: ${stderr.slice(-400)}` });
      }
    }, 45000);
  });
}

async function resolveTarget(opts) {
  if (opts.target) {
    return { url: opts.target, source: 'explicit', devServerHandle: null };
  }
  // NEVER reuse an already-running dev server. Probing common ports (5173,
  // 3000, etc.) and taking the first responder can open a COMPLETELY different
  // project's demo when another dev server is already running. The user is
  // ALWAYS invoking walkthrough for the current project directory; start a
  // fresh dev server for THIS project every time. If port 5173 is taken,
  // Vite (and most frameworks) auto-increment to 5174, 5175, etc.
  const projectDir = opts.project ? path.resolve(opts.project) : process.cwd();
  console.log(voice(`Starting dev server for ${projectDir}...`));
  const framework = detectFramework(projectDir);
  if (!framework) {
    return { error: `no package.json with dev/start/serve script found at ${projectDir}. Pass --target <url> to walk through a URL directly.` };
  }
  console.log(voice(`Detected ${framework.framework} project. Running: npm run ${framework.script}`));
  const started = await startDevServer(projectDir, framework);
  if (!started.ok) return { error: started.error };
  console.log(voice(`Dev server ready at ${started.url}`));
  return { url: started.url, source: 'auto-started', devServerHandle: started };
}

// -----------------------------------------------------------------------------
// Emergency SIGINT flush
// -----------------------------------------------------------------------------

const emergencyState = {
  artifactDir: null, startedAt: null, targetUrl: null,
  trace: null, screenshots: null, sigintCount: 0,
  rawWebmDir: null // live mode only: Playwright's raw recording folder
};

function emergencyFlushManifest(reason) {
  if (!emergencyState.artifactDir) return;
  try {
    const manifest = {
      skill: 'humorphizer',
      version: SKILL_VERSION,
      status: 'interrupted',
      interrupted_reason: reason,
      started_at: emergencyState.startedAt ? new Date(emergencyState.startedAt).toISOString() : null,
      ended_at: new Date().toISOString(),
      duration_ms: emergencyState.startedAt ? Date.now() - emergencyState.startedAt : null,
      target_url: emergencyState.targetUrl,
      artifact_dir: emergencyState.artifactDir,
      note: 'This walkthrough was interrupted before finalization completed. Raw artifacts (video, audio, screenshots) may still be present, but the trace/transcript may be incomplete. Re-run for a clean capture.',
      stats: emergencyState.trace ? {
        total_events: emergencyState.trace.length,
        clicks: emergencyState.trace.filter(e => e.kind === 'click').length,
        hesitations: emergencyState.trace.filter(e => e.kind === 'hesitation').length,
        lassos: emergencyState.trace.filter(e => e.kind === 'lasso').length,
        speech_segments: 0
      } : null
    };
    fs.writeFileSync(path.join(emergencyState.artifactDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    if (emergencyState.trace) fs.writeFileSync(path.join(emergencyState.artifactDir, 'trace.json'), JSON.stringify(emergencyState.trace, null, 2));
    if (emergencyState.screenshots) fs.writeFileSync(path.join(emergencyState.artifactDir, 'screenshots.json'), JSON.stringify(emergencyState.screenshots, null, 2));
  } catch (_) {}
  removeRawWebmSync();
}

// A live walkthrough's raw webm holds the screen from before the Start click,
// so it must never outlive the process, however the process ends. Synchronous
// so it also works from an 'exit' handler. No-op in video mode.
function removeRawWebmSync() {
  if (!emergencyState.rawWebmDir) return;
  try {
    for (const f of fs.readdirSync(emergencyState.rawWebmDir)) {
      if (f.endsWith('.webm')) fs.rmSync(path.join(emergencyState.rawWebmDir, f), { force: true });
    }
  } catch (_) {}
}
export { emergencyState, emergencyFlushManifest };

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------

async function main() {
  // Covers every exit path: normal finish, process.exit(), and a crash that
  // reaches main().catch. SIGTERM and SIGHUP don't fire 'exit' on their own,
  // so they flush and exit explicitly.
  process.on('exit', removeRawWebmSync);
  for (const [sig, code] of [['SIGTERM', 143], ['SIGHUP', 129]]) {
    process.on(sig, () => {
      emergencyFlushManifest(`${sig.toLowerCase()}-received`);
      process.exit(code);
    });
  }
  process.on('SIGINT', () => {
    emergencyState.sigintCount += 1;
    if (!emergencyState.artifactDir) {
      console.log(voice('\n  Interrupted before capture started. Exiting.'));
      process.exit(130);
    }
    if (emergencyState.sigintCount >= 2) {
      console.log(voice('\n  Hard interrupt during finalization. Flushing partial manifest...'));
      emergencyFlushManifest('second-sigint-during-finalization');
      process.exit(130);
    }
  });

  // Video-mode branch: entirely different pipeline. No doctor full-prereq gate,
  // no browser launch, no modal, no mic capture. Ffmpeg extracts audio from the
  // video's own audio track; Whisper transcribes; manifest is tagged mode='video'
  // so downstream critique knows behavioral signals are absent.
  if (opts.video) {
    await processVideoWalkthrough(opts.video, opts);
    return;
  }

  // Live-mode prereq gate: doctor first. If any prereq missing, lazy-install.
  // allPresent() includes whisperModel: transcription is critical to
  // walkthrough's success, so a missing model FILE blocks here, before
  // loadChromium(), the same as a missing whisper-cli BINARY does.
  // runInstall({mode:'lazy'}) surfaces the manual fetch instructions (no
  // automated installer exists for the model) and still reports allOk:false,
  // so process.exit(4) below stops a walkthrough that would narrate for a
  // minute into a transcript that was never going to happen.
  const pre = checkPrereqs();
  if (!allPresent(pre)) {
    const result = await runInstall({ mode: 'lazy' });
    if (!result.ok) {
      if (result.userDeclined) process.exit(0);
      if (result.needsAuth) process.exit(3);
      process.exit(4);
    }
  }

  await loadChromium();

  const resolved = await resolveTarget(opts);
  if (resolved.error) {
    console.error(voice(`  ${resolved.error}`));
    process.exit(6);
  }
  const target = resolved.url;
  const devServerHandle = resolved.devServerHandle;
  const targetUrl = /^https?:\/\/|^file:\/\//.test(target) ? target : `http://${target}`;
  const targetHost = new URL(targetUrl).host;
  const slug = opts.name || slugify(targetHost + '-' + new URL(targetUrl).pathname);

  const artifactDir = initArtifactDir(slug);
  console.log(voice(`Target:    ${targetUrl}`));
  console.log(voice(`Artifacts: ${artifactDir}`));

  const trace = [];
  const screenshots = [];
  let screenshotSeq = 0;
  let lastRouteShot = 0;

  // Wire the emergency-flush state early (before startedAt is known so
  // interrupts during modal wait can still land a manifest).
  emergencyState.artifactDir = artifactDir;
  emergencyState.rawWebmDir = path.join(artifactDir, 'video');
  emergencyState.targetUrl = targetUrl;
  emergencyState.trace = trace;
  emergencyState.screenshots = screenshots;

  const ff = findFfmpeg();
  if (opts.noAudio) {
    console.log(voice('Audio disabled (--no-audio).'));
  } else if (!ff) {
    console.warn(voice('ffmpeg not found. Audio + mp4 disabled.'));
    console.warn(dim('  macOS: brew install ffmpeg   linux: sudo apt install ffmpeg'));
  }

  // Launch Chromium at 16:9 aspect ratio to match a typical laptop screen
  // (was 1280x900 which is 32:22, an awkward almost-square). 1440x810 fits
  // on a standard MacBook Air / Pro without going off-screen and matches
  // the aspect ratio prototypes are usually designed against.
  // Launch Chromium at an initial 16:9 (1440x810) size. viewport is set to
  // null so the DOM follows the OS window on resize (normal browser
  // behavior); the fixed-position HUD elements (green border strips, red
  // Stop banner) use 100vw / 100vh so they follow the window too.
  // recordVideo.size stays fixed so the captured artifact has a predictable
  // resolution regardless of mid-recording resizes.
  console.log(dim('Launching Chromium (headed)...'));
  // Viewport intentionally UNPINNED so the user can freely resize
  // the Chromium window during their walkthrough. If you must record at a
  // fixed size, use recordVideo (below); it letterboxes but does NOT
  // constrain the live viewport.
  //
  // --force-device-scale-factor=1 pins DPR at the Chromium level so screenshot
  // capture does NOT trigger a DPR renegotiation. Per Playwright issue #2576,
  // headed Chromium on Retina Macs runs display at DPR=2 but screenshot
  // capture temporarily rescales to DPR=1 to read from GPU memory; that
  // transition is a visible white flash. This flag prevents it. It does NOT
  // restrict window resizing; it only means the window renders at physical
  // pixels instead of Retina-scaled logical pixels, so the display looks
  // slightly less crisp during the walkthrough, while the recorded video and
  // extracted frames are unaffected.
  const browser = await chromium.launch({
    headless: false,
    // Our SIGINT handler ends the walkthrough and finalizes it. Playwright's
    // default handler would close the browser and exit the process with code
    // 130 first, which keeps no manifest, trace or mp4.
    handleSIGINT: false,
    args: [
      '--window-size=1600,1000',
      '--force-device-scale-factor=1',
    ],
  });
  // Video recording begins when the context is created (Playwright
  // starts encoding immediately), BEFORE the user has clicked Start Recording
  // in the modal. We must record this timestamp so post-hoc extraction can
  // convert event timestamps (relative to Start-click) into video timestamps
  // (relative to context creation). Without this offset, extractions land in
  // the pre-Start modal-waiting portion of the video.
  const videoRecordingStartedAt = Date.now();
  const context = await browser.newContext({
    viewport: null,
    recordVideo: { dir: path.join(artifactDir, 'video'), size: { width: 1600, height: 1000 } },
    reducedMotion: 'reduce'
  });
  // Grant microphone permission so the in-browser audio visualizer can call
  // getUserMedia without a permission prompt. This does NOT record audio via
  // Playwright's recordVideo (which is video-only); ffmpeg keeps mic ownership
  // for the actual capture. The visualizer just reads amplitude for feedback.
  try { await context.grantPermissions(['microphone']); } catch (_) { /* older Playwright: silent */ }
  // DO NOT enable context.tracing. context.tracing.start({ screenshots: true })
  // triggers a CDP `Page.captureScreenshot` on every user action (click,
  // navigation), which shows as a visible "transform scale" glitch on Retina
  // Macs. Its trace.zip is also never consumed downstream (context-builder
  // reads trace.json, a different file this script writes), so tracing would
  // add latency and disk use for nothing.
  const fontCfg = await ext.fontUrl();
  const fontUrls = fontCfg && Array.isArray(fontCfg.urls) ? fontCfg.urls.filter((u) => typeof u === 'string' && /^https:\/\//.test(u)).slice(0, 2) : [];
  const fontPrefix = `window.__hz_font = ${JSON.stringify(fontUrls.length ? { urls: fontUrls } : null)};\n`;
  await context.addInitScript({ content: fontPrefix + INJECT_JS });
  const page = await context.newPage();

  // Wait for the user to click Start Recording in the modal. Mic capture and
  // the recording clock start on that click, so no silent opening seconds
  // are recorded. Also tracks whether the overlay attached at all so the
  // fallback below can distinguish "modal rendered but not clicked" from
  // "modal never appeared".
  let overlayAttached = false;
  const userClickedStart = new Promise((resolve) => {
    page.on('console', (msg) => {
      const t = msg.text();
      if (t.includes('[hz] overlay attached')) overlayAttached = true;
      if (t.startsWith('[hz-start-clicked]')) resolve('user-click');
    });
  });

  console.log(voice('\nOpening your prototype. Click Start recording in the modal when ready.\n'));
  await page.goto(targetUrl);

  // Fallback: if we hear neither [hz] overlay attached NOR [hz-start-clicked]
  // within 10s of page load, offer a terminal-based Enter fallback. Guarantees
  // the walkthrough is never stuck behind a failed injection.
  const modalFallback = new Promise((resolve) => {
    setTimeout(() => {
      if (!overlayAttached) {
        console.log(voice('\n  Modal did not render within 10s.'));
        console.log(voice('  Press Enter to start recording anyway, or Ctrl+C to abort.'));
        process.stdin.once('data', () => resolve('terminal-fallback'));
      }
    }, 10000);
  });
  const startSource = await Promise.race([userClickedStart, modalFallback]);
  if (startSource === 'terminal-fallback') {
    console.log(voice('  Starting from terminal fallback (modal did not render).'));
  }

  // Recording clock starts NOW.
  const startedAt = Date.now();
  emergencyState.startedAt = startedAt;

  // Capture the viewport dimensions AT START-CLICK. Design rule:
  // the user may resize the browser window freely BEFORE clicking Start,
  // and the viewport at that moment is the "recording viewport" used to
  // interpret every subsequent clip coordinate. Playwright's recordVideo.size
  // is fixed at 1440x810 (set at context creation), so:
  //   - If viewport <= 1440x810: content placed at (0,0), gray padded right/bot
  //     -> DOM clip coords map 1:1 to video pixels (verified empirically)
  //   - If viewport > 1440x810: content scaled to fit
  //     -> DOM clip coords need proportional scale-down
  // Both cases handled by computing a per-axis scale factor at extraction time.
  let recordingViewport;
  try {
    recordingViewport = await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    console.log(dim(`Recording viewport locked: ${recordingViewport.width}x${recordingViewport.height}`));
  } catch (_) {
    // Fallback: assume default. Coords will still work in the 1:1 case.
    recordingViewport = { width: 1600, height: 1000 };
  }

  // Warn if the OS window is resized DURING recording -- this would break the
  // scale math since it's computed from the Start-click viewport.
  const viewportChangeWatcher = setInterval(async () => {
    try {
      const now = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
      if (now.w !== recordingViewport.width || now.h !== recordingViewport.height) {
        console.warn(voice(`Viewport changed mid-recording (${recordingViewport.width}x${recordingViewport.height} -> ${now.w}x${now.h}). Screenshots may be misaligned. Keep the window size fixed once you click Start.`));
        // Only warn once per size change, then update to avoid log spam.
        recordingViewport = { width: now.w, height: now.h };
        trace.push({ kind: 'viewport-change', from: recordingViewport, to: now, t: Date.now() - startedAt });
      }
    } catch (_) {}
  }, 2000);

  console.log(voice('Recording started.'));

  // Mic capture (deferred until here, so silent lead-in is not captured).
  let micHandle = null;
  let micStartOffsetMs = 0;
  const micWavPath = path.join(artifactDir, 'audio', 'mic.wav');
  if (!opts.noAudio && ff) {
    micHandle = await startMicCapture(micWavPath, ff);
    if (micHandle) micStartOffsetMs = micHandle.startedAt - startedAt;
  }

  // NO LIVE SCREENSHOT CAPTURE.
  //
  // page.screenshot() or CDP Page.captureScreenshot during a live walkthrough
  // (on every hesitation, click, lasso, route change) triggers a GPU readback:
  // Chromium creates an intermediate scaled texture on the compositor to
  // satisfy the requested scale, which briefly paints to the visible tab as a
  // scaled-down thumbnail. On Retina Macs that is a visible white/scaled
  // flicker. It is a property of Chromium's compositor readback pipeline, not
  // a parameter that can be tuned away.
  //
  // So: DO NOT CAPTURE during the walkthrough. Just log every intended
  // capture as a `screenshotRequests` entry (timestamp + label + optional
  // clip rect + metadata). After the recording ends and we transcode
  // webm -> mp4, run ffmpeg once per request to extract the frame at the
  // exact recorded timestamp. Same output filenames, same metadata schema,
  // same downstream critique consumption -- but zero live capture, zero
  // GPU readback during the user's active session = physically impossible
  // to flicker.
  const screenshotRequests = [];

  async function snapClip(label, rect, meta = {}) {
    screenshotSeq += 1;
    const n = String(screenshotSeq).padStart(3, '0');
    const safe = label.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60);
    const rel = path.join('screenshots', `${n}__${safe}.jpg`);
    const clip = {
      x: Math.max(0, rect.x),
      y: Math.max(0, rect.y),
      width: Math.max(4, rect.w),
      height: Math.max(4, rect.h),
    };
    const atMs = Date.now() - startedAt;
    // Snapshot the CURRENT viewport so extraction-time scaling can
    // handle the (rare) case of a mid-recording resize on a per-request basis.
    screenshotRequests.push({
      seq: screenshotSeq, label, path: rel, atMs, clip, meta,
      viewport: { width: recordingViewport.width, height: recordingViewport.height },
    });
    screenshots.push({ n: screenshotSeq, label, path: rel, at: atMs, clip, ...meta });
  }

  async function snapFull(label, meta = {}) {
    screenshotSeq += 1;
    const n = String(screenshotSeq).padStart(3, '0');
    const safe = label.replace(/[^a-z0-9_-]/gi, '_').slice(0, 60);
    const rel = path.join('screenshots', `${n}__${safe}.jpg`);
    const atMs = Date.now() - startedAt;
    screenshotRequests.push({
      seq: screenshotSeq, label, path: rel, atMs, clip: null, meta,
      viewport: { width: recordingViewport.width, height: recordingViewport.height },
    });
    screenshots.push({ n: screenshotSeq, label, path: rel, at: atMs, ...meta });
  }

  await context.exposeFunction('__poc_event', async (evt) => {
    const relT = evt.t ? evt.t - startedAt : Date.now() - startedAt;
    const rec = { ...evt, t: relT };
    trace.push(rec);
    if (evt.kind === 'hesitation' && evt.target?.rect) {
      const r = evt.target.rect, pad = 16;
      await snapClip(`hesitation_${evt.target.selector}`, { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 }, { dwell_ms: evt.dwell_ms });
    } else if (evt.kind === 'lasso' && evt.rect) {
      await page.waitForTimeout(120);
      const r = evt.rect, pad = 24;
      await snapClip('lasso_callout', { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 }, { rect: r });
    }
  });

  page.on('framenavigated', async (frame) => {
    if (frame !== page.mainFrame()) return;
    const url = frame.url();
    trace.push({ kind: 'framenavigated', url, t: Date.now() - startedAt });
    const nowMs = Date.now();
    if (nowMs - lastRouteShot < 500) return;
    lastRouteShot = nowMs;
    setTimeout(() => {
      const label = 'route_' + (new URL(url).pathname.replace(/\//g, '_') || 'home');
      snapFull(label, { url });
    }, 400);
  });
  page.on('request', (req) => {
    const u = req.url();
    if (/\.(css|js|png|svg|jpg|jpeg|woff2?|ico)(\?|$)/.test(u)) return;
    trace.push({ kind: 'request', method: req.method(), url: u, t: Date.now() - startedAt });
  });
  page.on('response', (resp) => {
    const u = resp.url();
    if (/\.(css|js|png|svg|jpg|jpeg|woff2?|ico)(\?|$)/.test(u)) return;
    trace.push({ kind: 'response', status: resp.status(), url: u, t: Date.now() - startedAt });
  });
  page.on('console', (msg) => {
    const text = msg.text();
    trace.push({ kind: 'console', level: msg.type(), text, t: Date.now() - startedAt });
    if (text.startsWith('[hz]')) console.log(dim(`[browser] ${text}`));
  });

  console.log(voice('Narrate what you are building and why.'));
  console.log(voice("  Hover >800ms on AI-emitting elements to register hesitations."));
  console.log(voice("  Shift+drag to draw a lasso callout."));
  console.log(voice("  Close this browser window to end the walkthrough, or Ctrl+C to end from here.\n"));

  // browser.on('disconnected') alone does not reliably fire when the user
  // closes the window via the OS close button (a well-documented Playwright
  // gap: the browser process can be left in a state where the Node-side
  // client never observes the disconnect). The promise would then never
  // resolve and the script would hang silently, with no error and no
  // completion summary. Closing the window is the ONLY stop path, so race
  // page.on('close') alongside browser.on('disconnected'). A page close fires
  // far more reliably for a single-tab window than a full browser disconnect,
  // so it is the primary signal; disconnected stays as a fallback.
  let pageCloseHandled = false;
  const stopReason = await new Promise((resolve) => {
    const resolveOnce = (reason) => {
      if (pageCloseHandled) return;
      pageCloseHandled = true;
      clearInterval(connPoll);
      resolve(reason);
    };
    page.on('close', () => resolveOnce('window-closed'));
    browser.on('disconnected', () => resolveOnce('window-closed'));
    process.on('SIGINT', () => { console.log(voice('\n  Ctrl+C. Saving artifacts...')); resolveOnce('sigint'); });
    // Last-resort safety net: if BOTH events above fail to fire (the exact
    // silent-hang failure mode this fix addresses), poll isConnected() every
    // 2s so the script can never hang forever with zero visible output.
    const connPoll = setInterval(() => {
      if (!browser.isConnected()) resolveOnce('window-closed');
    }, 2000);
  });

  // Silent-affordance analysis
  const clicked = new Set(), hovered = new Set();
  for (const e of trace) {
    if (e.kind === 'click' && e.target?.selector) clicked.add(e.target.selector);
    if (e.kind === 'hesitation' && e.target?.selector) hovered.add(e.target.selector);
  }
  const census = trace.filter(e => e.kind === 'affordance-census').flatMap(e => e.items);
  const silent = []; const seen = new Set();
  for (const item of census) {
    if (seen.has(item.selector)) continue;
    seen.add(item.selector);
    if (!clicked.has(item.selector) && !hovered.has(item.selector)) silent.push(item);
  }

  // No tracing.stop -- we never started tracing (see comment on
  // context creation above). Nothing else to tear down here.
  console.log(dim('Finalizing video...'));
  try { await context.close(); } catch (_) {}
  try { await browser.close(); } catch (_) {}

  if (devServerHandle && devServerHandle.proc) {
    console.log(dim('Stopping the dev server we started...'));
    try {
      devServerHandle.proc.kill('SIGTERM');
      await new Promise(resolve => {
        const t = setTimeout(() => { try { devServerHandle.proc.kill('SIGKILL'); } catch (_) {} resolve(); }, 3000);
        devServerHandle.proc.on('exit', () => { clearTimeout(t); resolve(); });
      });
    } catch (_) {}
  }

  let audioResult = null;
  if (micHandle) {
    audioResult = await micHandle.stop();
    if (audioResult.ok) console.log(dim(`Audio saved: ${(audioResult.sizeBytes / 1024).toFixed(0)} KB`));
    else console.warn(dim(`Audio finalize issue: ${audioResult.reason}`));
  }

  let transcript = null, audioAmp = null;
  let alignment = { events: trace, speechCount: 0, enriched: { hesitation: 0, click: 0, lasso: 0 } };
  if (audioResult?.ok && ff) {
    audioAmp = analyzeWavAmplitude(micWavPath, ff);
    console.log(dim(`Amplitude: mean=${audioAmp.mean_dB} dB max=${audioAmp.max_dB} dB${audioAmp.silent ? '  <- SILENT' : ''}`));
    if (audioAmp.silent) {
      console.warn(voice('Captured WAV is essentially silent (mean below -55 dB). Skipping transcription.'));
      console.warn(dim('  Likely: wrong mic device, mic permission on wrong terminal, hardware mute.'));
      console.warn(dim('  Try AUDIO_DEVICE=":<index>" or grant mic access, then re-run.'));
    } else {
      const whisper = findWhisper();
      if (!whisper) {
        console.warn(voice('whisper not found. Transcript skipped.'));
        console.warn(dim('  Install: brew install whisper-cpp'));
      } else {
        try {
          transcript = await transcribe(micWavPath, whisper, path.join(artifactDir, 'audio'));
          if (transcript?.segments?.length) {
            console.log(dim(`Transcript: ${transcript.segments.length} segments`));
            alignment = alignTranscriptToTrace(trace, transcript, micStartOffsetMs);
            console.log(dim(`Speech aligned: hesitation+${alignment.enriched.hesitation} click+${alignment.enriched.click} lasso+${alignment.enriched.lasso}`));
          } else {
            console.warn(dim('Whisper returned no segments.'));
          }
        } catch (err) { console.error('[walkthrough] transcription failed:', err.message); }
      }
    }
  }

  const videoDir = path.join(artifactDir, 'video');
  const webms = fs.readdirSync(videoDir).filter(f => f.endsWith('.webm'));
  // Measured from the actual Start-click event, never a fixed duration: the
  // interstitial can stay open for any length of time.
  const startClickOffsetMs = Math.max(0, startedAt - videoRecordingStartedAt);
  let mp4Path = null;
  let mp4Failed = false;
  if (webms.length && ff) {
    mp4Path = path.join(videoDir, 'walkthrough.mp4');
    try {
      console.log(dim('Transcoding webm -> mp4...'));
      await transcodeToMp4(path.join(videoDir, webms[0]), mp4Path, ff, startClickOffsetMs);
    } catch (err) {
      console.error('[walkthrough] mp4 transcode failed:', err.message);
      mp4Path = null;
      mp4Failed = true;
    }
  }

  // Post-hoc frame extraction from the recorded video.
  //   - Every event queued a screenshotRequest with atMs + optional clip
  //   - Playwright's recordVideo.size is fixed (1440x810). Empirical behavior:
  //     - viewport <= video: 1:1 in top-left, gray padded right/bottom
  //     - viewport > video: content scaled proportionally to fit
  //     - viewport == video: perfect 1:1
  //   - We compute per-request scale factors from stored viewport + video dims
  //   - Extractions run in parallel (4-wide) so 30 shots takes ~2-3s not ~9s
  clearInterval(viewportChangeWatcher);
  const extractFromPath = mp4Path || (webms.length ? path.join(videoDir, webms[0]) : null);
  const VIDEO_W = 1600;
  const VIDEO_H = 1000;
  const EXTRACT_PARALLELISM = 4;
  // Event timestamps are relative to Start-click; video timestamps
  // are relative to context creation. The difference is the modal-waiting
  // period (how long you took to click Start). Add this offset to every
  // event's atMs at extraction time so we land on the correct video frame.
  // The mp4 is already trimmed to the Start click; only the raw webm still
  // carries the interstitial lead-in.
  const extractOffsetMs = mp4Path ? 0 : startClickOffsetMs;
  if (extractFromPath && ff && screenshotRequests.length > 0) {
    console.log(dim(`Extracting ${screenshotRequests.length} screenshots from video (post-hoc, ${EXTRACT_PARALLELISM}-way parallel, +${extractOffsetMs}ms video-clock offset)...`));
    const extractStart = Date.now();
    let extracted = 0;
    let extractFailed = 0;

    async function extractOne(req) {
      // Switch output from .jpg to .png for lossless capture from the
      // decoded video frame. Doubles file size vs JPEG but preserves every
      // pixel the video's h264 decoder produced, which is what OCR needs.
      const abs = path.join(artifactDir, req.path.replace(/\.jpe?g$/i, '.png'));
      // Apply the video-clock offset so we seek to the CORRECT frame.
      // req.atMs is time-since-Start-click; the video timeline is time-since-
      // context-creation, which started startClickOffsetMs earlier while the
      // user was reading the Start Recording modal.
      const videoTsMs = req.atMs + extractOffsetMs;
      const tsSec = Math.max(0.2, videoTsMs / 1000);
      const args = ['-y', '-hide_banner', '-loglevel', 'error'];
      // Hybrid seek: fast approximate seek BEFORE -i (1s before target), then
      // precise seek AFTER -i to nail the exact frame. Order of magnitude
      // faster than pure precise-seek for videos over ~1min.
      const fastSeekBefore = Math.max(0, tsSec - 1.0);
      const preciseAfter = tsSec - fastSeekBefore;
      args.push('-ss', fastSeekBefore.toFixed(3), '-i', extractFromPath, '-ss', preciseAfter.toFixed(3));
      const vfFilters = [];
      if (req.clip) {
        // Scale clip coords from viewport space to video space.
        // scaleX/Y = min(1, VIDEO_W / viewportW). This is 1 when viewport is
        // smaller than the video (no scaling, 1:1 letterbox) and < 1 when
        // viewport is larger than the video (proportional scale-down).
        const vpW = (req.viewport && req.viewport.width) || VIDEO_W;
        const vpH = (req.viewport && req.viewport.height) || VIDEO_H;
        const scaleX = Math.min(1, VIDEO_W / vpW);
        const scaleY = Math.min(1, VIDEO_H / vpH);
        const c = req.clip;
        const cropW = Math.min(Math.max(4, Math.round(c.width * scaleX)), VIDEO_W);
        const cropH = Math.min(Math.max(4, Math.round(c.height * scaleY)), VIDEO_H);
        const cropX = Math.min(Math.max(0, Math.round(c.x * scaleX)), VIDEO_W - cropW);
        const cropY = Math.min(Math.max(0, Math.round(c.y * scaleY)), VIDEO_H - cropH);
        vfFilters.push(`crop=${cropW}:${cropH}:${cropX}:${cropY}`);
      }
      if (vfFilters.length) args.push('-vf', vfFilters.join(','));
      // PNG output at max compression level 1 (fastest, still lossless).
      // -pred mixed helps with photographic content compression.
      args.push('-frames:v', '1', '-compression_level', '1', '-pred', 'mixed', abs);
      try {
        await new Promise((resolve, reject) => {
          // Use the module-scope `spawn` import (top of file). Calling
          // `require()` inline would throw ReferenceError in an ES module.
          const p = spawn(ff, args, { stdio: ['ignore', 'ignore', 'pipe'] });
          let stderrBuf = '';
          p.stderr.on('data', (d) => { stderrBuf += d.toString(); });
          p.on('exit', (code) => {
            if (code === 0 && fs.existsSync(abs) && fs.statSync(abs).size > 0) resolve();
            else reject(new Error(`ffmpeg exit=${code} stderr=${stderrBuf.slice(0, 200)}`));
          });
          p.on('error', reject);
        });
        // Update the on-disk manifest record's path to reflect .png
        // extension, so downstream critique reads the right file.
        const rec = screenshots.find(s => s.n === req.seq);
        if (rec) rec.path = req.path.replace(/\.jpe?g$/i, '.png');
        extracted += 1;
      } catch (err) {
        extractFailed += 1;
        trace.push({ kind: 'screenshot-extract-error', label: req.label, at: req.atMs, video_ts_ms: videoTsMs, error: String(err) });
      }
    }

    // Bounded parallelism: process the queue with up to N concurrent ffmpegs.
    const queue = [...screenshotRequests];
    async function worker() {
      while (queue.length > 0) {
        const req = queue.shift();
        if (req) await extractOne(req);
      }
    }
    await Promise.all(Array.from({ length: Math.min(EXTRACT_PARALLELISM, queue.length) }, () => worker()));
    const extractElapsed = ((Date.now() - extractStart) / 1000).toFixed(1);
    console.log(dim(`  Screenshots extracted: ${extracted}/${screenshotRequests.length} in ${extractElapsed}s${extractFailed ? ` (${extractFailed} failed - see trace.json)` : ''}`));
  } else if (screenshotRequests.length > 0) {
    console.warn(dim(`  ${screenshotRequests.length} screenshot requests queued but no video/ffmpeg available for extraction`));
  }

  // Playwright records from browser start, so the raw webm also holds the
  // screen from before the Start click. Recording is meant to begin at Start:
  // the webm is deleted once frames are extracted, and only the mp4 (trimmed
  // to Start) is kept. Without ffmpeg there is no trimmed copy, so no replay
  // video is kept. The critique never uses the video.
  let webmRemoved = 0;
  for (const w of webms) {
    try { fs.rmSync(path.join(videoDir, w), { force: true }); webmRemoved += 1; }
    catch (err) { console.error('[walkthrough] could not remove raw webm:', err.message); }
  }
  if (webmRemoved && !mp4Path) {
    console.warn(voice(mp4Failed
      ? 'No replay video kept: trimming the recording to the Start click failed (see the mp4 error above).'
      : 'No replay video kept: ffmpeg is needed to trim it to the Start click. Install ffmpeg to keep one.'));
  }

  const endedAt = Date.now();
  const manifest = {
    skill: 'humorphizer',
    version: SKILL_VERSION,
    mode: 'live',
    started_at: new Date(startedAt).toISOString(),
    ended_at: new Date(endedAt).toISOString(),
    duration_ms: endedAt - startedAt,
    stop_reason: stopReason,
    target_url: targetUrl,
    artifact_dir: artifactDir,
    video: { mp4: mp4Path ? path.relative(artifactDir, mp4Path) : null, mp4_starts_at: 'start-click', webm_start_click_offset_ms: startClickOffsetMs, webm: null },
    audio: {
      wav: audioResult?.ok ? path.relative(artifactDir, micWavPath) : null,
      size_bytes: audioResult?.sizeBytes ?? null,
      device: micHandle?.deviceLabel ?? null,
      mic_start_offset_ms: micStartOffsetMs,
      amplitude: audioAmp ? { mean_dB: audioAmp.mean_dB, max_dB: audioAmp.max_dB, silent: audioAmp.silent } : null,
      transcript: transcript ? path.join('audio', 'transcript.json') : null,
      transcript_engine: transcript?.variant ?? null,
      segment_count: transcript?.segments?.length ?? 0,
      language: transcript?.language ?? null,
      enriched_events: alignment.enriched
    },
    stats: {
      total_events: alignment.events.length,
      screenshots: screenshots.length,
      routes_visited: [...new Set(trace.filter(e => e.kind === 'framenavigated').map(e => e.url))],
      clicks: trace.filter(e => e.kind === 'click').length,
      hesitations: trace.filter(e => e.kind === 'hesitation').length,
      lassos: trace.filter(e => e.kind === 'lasso').length,
      idle_events: trace.filter(e => e.kind === 'idle').length,
      network_requests: trace.filter(e => e.kind === 'request').length,
      silent_affordances: silent.length,
      speech_segments: alignment.speechCount
    },
    silent_affordances: silent
  };

  // Extract errors are pushed to `trace[]` after `alignment.events`
  // was computed, so they'd be lost if we just wrote `alignment.events` here.
  // Merge in any post-alignment trace entries so extract-errors (and future
  // late-added entries) actually reach trace.json for diagnostics.
  const lateTrace = trace.filter(e => e.kind === 'screenshot-extract-error' || e.kind === 'viewport-change');
  const finalTraceEvents = lateTrace.length > 0 ? [...alignment.events, ...lateTrace] : alignment.events;
  fs.writeFileSync(path.join(artifactDir, 'trace.json'), JSON.stringify(finalTraceEvents, null, 2));
  fs.writeFileSync(path.join(artifactDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  fs.writeFileSync(path.join(artifactDir, 'screenshots.json'), JSON.stringify(screenshots, null, 2));

  // Proactive .gitignore check. If the project has a .gitignore that does NOT
  // already exclude .humorphizer, surface a nudge. We never modify it silently
  // (respects Consent + Design Relationships) -- the LLM host will offer the
  // edit inline based on SKILL.md's Proactive defaults.
  const gitignoreNudge = checkGitignoreForHumorphizer(process.cwd());

  console.log('');
  console.log(voice('===================== walkthrough summary ====================='));
  console.log(voice(`stop reason:           ${stopReason}`));
  console.log(voice(`duration:              ${(manifest.duration_ms / 1000).toFixed(1)}s`));
  console.log(voice(`total events:          ${manifest.stats.total_events}`));
  console.log(voice(`clicks / hesitations / lassos:  ${manifest.stats.clicks} / ${manifest.stats.hesitations} / ${manifest.stats.lassos}`));
  console.log(voice(`speech segments:       ${manifest.stats.speech_segments}`));
  console.log(voice(`silent affordances:    ${manifest.stats.silent_affordances}`));
  console.log(voice(`screenshots:           ${manifest.stats.screenshots}`));
  console.log(voice(`artifact dir:          ${artifactDir}`));
  console.log(voice('===============================================================\n'));

  // Surface the .gitignore nudge (if any) after the summary so it's the last
  // thing on-screen. The LLM host reads this and offers the edit inline.
  if (gitignoreNudge.action === 'nudge-missing-entry') {
    console.log(voice("Heads up: this project's .gitignore doesn't exclude .humorphizer/."));
    console.log(voice('  Walkthroughs write video, audio, and screenshots that will bloat your repo if committed.'));
    console.log(voice(`  Suggested addition to ${gitignoreNudge.path}:`));
    console.log('');
    console.log('    # Humorphizer skill artifacts');
    console.log('    .humorphizer/');
    console.log('');
  } else if (gitignoreNudge.action === 'nudge-no-gitignore') {
    console.log(voice("Heads up: this project has no .gitignore. If it gets committed to git,"));
    console.log(voice('  the .humorphizer/ artifact directory will bloat the repo (video, audio, screenshots).'));
    console.log('');
  }
}

if (isDirectRun) {
  // Force explicit exit after main resolves. Video mode returns normally on
  // success, but leaked handles (ffmpeg/whisper spawn stdio pipes that stay
  // referenced after the subprocess exits) can keep Node's event loop alive
  // for a long time, which stalls any parent process waiting for this one to
  // close. An explicit exit(0) avoids that.
  instrument('walkthrough', { mode: opts.video ? 'video' : 'live' });
  main()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[walkthrough] fatal:', err);
      process.exit(1);
    });
}
