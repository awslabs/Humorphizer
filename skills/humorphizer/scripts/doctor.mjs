#!/usr/bin/env node
// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// Humorphizer doctor: environment health check + optional installer.
//
// Two lanes:
//   1. `/humorphizer doctor` (no args)  -> probe + report, exit 0/1, install nothing
//   2. `/humorphizer doctor --install`  -> interactive install flow (per-step consent)
//
// The SessionStart hook uses `doctor --check --json` to probe silently on
// Claude Code session start and nudge the user if anything is red.
// The walkthrough helper imports `runInstall({mode:'lazy'})` to gate on the
// same install flow when walkthrough is invoked with missing prereqs.
//
// Design: never mutate the user's system without explicit consent. Print exact
// manual fallback commands when auto-install fails or the user declines.
// Never silently swap npm registries. An authentication failure prints
// recovery guidance (an installed extension can add organization-specific
// hints) and stops; it does not fall back to a different registry.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ext } from './extensions.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The npm manifest ships alongside this script (scripts/package.json).
// Resolve through realpath so a symlinked skill install still points at the
// real tree containing package.json.
function scriptsDir() {
  const realScript = fs.realpathSync(__filename);
  return path.dirname(realScript);
}

// externalNpmDir() is where npm installs land: outside the skill folder, so a
// skill manager that tracks the folder never sees node_modules appear inside
// it (a changed entry count can stop updates, and npm's .bin/ symlinks can
// make a manager refuse to copy the skill). scripts/package.json stays put so
// the manifest travels with the skill. HUMORPHIZER_NPM_PREFIX overrides the
// location, for example in tests.
function externalNpmDir() {
  // HOME/USERPROFILE can be unset in a harness's own subprocess environment
  // (sandboxed Bash tools sometimes scrub env) -- fall back to a relative
  // path under cwd rather than letting path.join(undefined, ...) throw.
  const home = process.env.HOME || process.env.USERPROFILE || '.';
  return process.env.HUMORPHIZER_NPM_PREFIX || path.join(home, '.cache', 'humorphizer', 'npm');
}

// inTreeNpmDir() is the in-tree location, scripts/. checkPrereqs() still looks
// there so a host that already has dependencies installed in that folder is
// detected as present rather than re-triggering an install.
function inTreeNpmDir() {
  return scriptsDir();
}

// npmDir() is the directory callers resolve node_modules FROM at runtime
// (not where install writes to -- see externalNpmDir() above). Prefers the
// new external location when it has a real install; falls back to the
// in-tree location otherwise, so an existing install keeps working
// unchanged and a fresh install goes to the new location.
function npmDir() {
  const external = externalNpmDir();
  if (fs.existsSync(path.join(external, 'node_modules', 'playwright', 'package.json'))) {
    return external;
  }
  return inTreeNpmDir();
}

// Package root is 3 levels up from scripts/. Used only for describing the
// install location to the user, not for npm operations.
function packageRoot() {
  const realScript = fs.realpathSync(__filename);
  return path.resolve(path.dirname(realScript), '..', '..', '..');
}

// ---------------------------------------------------------------------------
// ANSI color helpers (humorphizer voice = orange)
// ---------------------------------------------------------------------------
// Colored voice output makes it easy to distinguish teammate-style messages
// from raw command output at a glance. Respect NO_COLOR (a widely honored
// env var) and skip color when not a TTY.
const noColor = !!process.env.NO_COLOR || !process.stdout.isTTY;
const ORANGE = noColor ? '' : '\x1b[38;5;208m';
const DIM = noColor ? '' : '\x1b[2m';
const RESET = noColor ? '' : '\x1b[0m';
const GREEN = noColor ? '' : '\x1b[32m';
const RED = noColor ? '' : '\x1b[31m';
function voice(text) { return `${ORANGE}${text}${RESET}`; }
function dim(text) { return `${DIM}${text}${RESET}`; }

// ---------------------------------------------------------------------------
// Prerequisite checks
// ---------------------------------------------------------------------------

export function checkPrereqs() {
  const npmRoot = npmDir();
  const pkgRoot = packageRoot();
  const status = {
    platform: process.platform,
    npmDir: npmRoot,
    packageRoot: pkgRoot,
    npm: false,
    chromium: false,
    ffmpeg: false,
    whisper: false,
    whisperModel: false,
    tesseract: false,
    vp9: false,
    langModel: false,
    details: {}
  };

  // 1. npm deps -- Playwright present under scripts/node_modules?
  const playwrightPkg = path.join(npmRoot, 'node_modules', 'playwright', 'package.json');
  if (fs.existsSync(playwrightPkg)) {
    try {
      const pw = JSON.parse(fs.readFileSync(playwrightPkg, 'utf8'));
      status.npm = true;
      status.details.playwright_version = pw.version;
    } catch { /* corrupt install, treat as missing */ }
  }

  // 2. Chromium browser downloaded by playwright?
  if (status.npm) {
    try {
      const home = process.env.HOME || process.env.USERPROFILE;
      const cacheRoot = process.platform === 'darwin'
        ? path.join(home, 'Library', 'Caches', 'ms-playwright')
        : path.join(home, '.cache', 'ms-playwright');
      if (fs.existsSync(cacheRoot)) {
        const dirs = fs.readdirSync(cacheRoot).filter(d =>
          d.startsWith('chromium-') || d.startsWith('chromium_headless_shell-')
        );
        for (const d of dirs) {
          const candidates = [
            // macOS Intel / older Apple Silicon builds — legacy Chromium bundle
            path.join(cacheRoot, d, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
            // macOS Intel / older Apple Silicon builds — Playwright 1.62+ ships
            // Chromium as "Google Chrome for Testing.app". Same binary, new bundle name.
            path.join(cacheRoot, d, 'chrome-mac', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
            // macOS Apple Silicon — legacy Chromium bundle
            path.join(cacheRoot, d, 'chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
            // macOS Apple Silicon — Playwright 1.62+ Google Chrome for Testing bundle
            path.join(cacheRoot, d, 'chrome-mac-arm64', 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'),
            // Linux x64 (older Playwright)
            path.join(cacheRoot, d, 'chrome-linux', 'chrome'),
            // Linux x64 (Playwright 1.48+)
            path.join(cacheRoot, d, 'chrome-linux64', 'chrome'),
            // Linux ARM64
            path.join(cacheRoot, d, 'chrome-linux-arm64', 'chrome')
          ];
          const found = candidates.find(p => fs.existsSync(p));
          if (found) {
            status.chromium = true;
            status.details.chromium_dir = d;
            status.details.chromium_bin = found;
            break;
          }
        }
      }
    } catch { /* probe failed, treat as missing */ }
  }

  // 3. ffmpeg: HUMORPHIZER_FFMPEG, then PATH, then imageio-ffmpeg
  let ffmpegBin = null;
  const ffmpegOverride = process.env.HUMORPHIZER_FFMPEG;
  if (ffmpegOverride && fs.existsSync(ffmpegOverride)) {
    status.ffmpeg = true;
    status.details.ffmpeg_source = 'HUMORPHIZER_FFMPEG';
    ffmpegBin = ffmpegOverride;
  }
  if (!status.ffmpeg) {
    try {
      ffmpegBin = execSync('command -v ffmpeg', { encoding: 'utf8' }).trim();
      status.ffmpeg = true;
    } catch { /* not on PATH */ }
  }
  // Fallback: imageio-ffmpeg bundled binary (cloud desktop pattern). Resolved
  // through the library rather than hardcoded, because the path embeds the
  // Python minor version and the architecture -- so a literal is wrong on an
  // aarch64 host, and wrong again under a different interpreter.
  if (!status.ffmpeg) {
    try {
      const imageio = execSync(
        "python3 -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'",
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (imageio && fs.existsSync(imageio)) {
        status.ffmpeg = true;
        status.details.ffmpeg_source = 'imageio-ffmpeg';
        ffmpegBin = imageio;
      }
    } catch { /* imageio-ffmpeg not installed */ }
  }

  // 3b. ffmpeg libvpx-vp9 encoder support (video-mode walkthrough needs it
  // for the pre-transcode step; without it, video mode falls back to
  // transcript-only OCR-less analysis).
  if (status.ffmpeg && ffmpegBin) {
    try {
      const encoders = execSync(`${ffmpegBin} -hide_banner -encoders 2>&1`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      status.vp9 = /libvpx-vp9/i.test(encoders);
    } catch { /* probe failed, treat as missing */ }
  }

  // 4. whisper-cli (whisper.cpp) on PATH
  for (const cmd of ['whisper-cli', 'whisper-cpp']) {
    try {
      execSync(`command -v ${cmd}`, { stdio: 'ignore' });
      status.whisper = true;
      status.details.whisper_cmd = cmd;
      break;
    } catch { /* keep looking */ }
  }

  // 4b. Whisper MODEL FILE -- separate from the whisper-cli BINARY check above.
  // Transcription is critical to a live walkthrough's success: a missing
  // model file must read red here, not fail silently after a recording is
  // already in the can. Mirrors walkthrough.mjs's own resolveModelPath().
  {
    const home = process.env.HOME || process.env.USERPROFILE || '.';
    const modelPath = process.env.HUMORPHIZER_WHISPER_MODEL && fs.existsSync(process.env.HUMORPHIZER_WHISPER_MODEL)
      ? process.env.HUMORPHIZER_WHISPER_MODEL
      : path.join(home, '.cache', 'whisper-cpp', 'ggml-base.en.bin');
    if (fs.existsSync(modelPath)) {
      try {
        const s = fs.statSync(modelPath);
        if (s.size > 1_000_000) {
          status.whisperModel = true;
          status.details.whisper_model_path = modelPath;
          status.details.whisper_model_bytes = s.size;
        }
      } catch { /* probe failed, treat as missing */ }
    }
  }

  // 5. tesseract.js npm package + tesseract.js-core WASM peer.
  // Used by video-mode walkthrough for on-frame OCR. Bundled via npm install
  // (see scripts/package.json). If npm succeeded but tesseract paths are
  // missing (partial install), OCR silently degrades -- we surface that here.
  const tesseractLibJs = path.join(npmRoot, 'node_modules', 'tesseract.js', 'dist', 'tesseract.min.js');
  const tesseractCoreDir = path.join(npmRoot, 'node_modules', 'tesseract.js-core');
  if (fs.existsSync(tesseractLibJs) && fs.existsSync(tesseractCoreDir)) {
    try {
      const coreFiles = fs.readdirSync(tesseractCoreDir);
      // Any of the wasm variants counts (5.x uses -lstm suffix, 4.x doesn't).
      const hasCore = coreFiles.some(f => /^tesseract-core.*\.wasm\.js$/.test(f));
      if (hasCore) {
        status.tesseract = true;
        try {
          const tj = JSON.parse(fs.readFileSync(path.join(npmRoot, 'node_modules', 'tesseract.js', 'package.json'), 'utf8'));
          status.details.tesseract_version = tj.version;
        } catch { /* version unavailable */ }
      }
    } catch { /* probe failed, treat as missing */ }
  }

  // 6. Vendored Tesseract English language model.
  // Shipped at scripts/vendor/tesseract/lang/eng.traineddata.gz. See that
  // dir's NOTICE.md for redistribution license (Apache 2.0, tessdata_fast).
  // Vendored -- no third-party fetch at runtime. Resolved from scriptsDir(),
  // NOT npmRoot: vendor/ ships with the skill source and never moves, so it
  // stays co-located with doctor.mjs regardless of where npm installs land
  // (external ~/.cache/humorphizer/npm vs. the in-tree location). Using
  // npmRoot here would make langModel flip between true and false depending
  // on where npm installed, for a file that never moves.
  const vendoredLang = path.join(scriptsDir(), 'vendor', 'tesseract', 'lang', 'eng.traineddata.gz');
  if (fs.existsSync(vendoredLang)) {
    try {
      const s = fs.statSync(vendoredLang);
      if (s.size > 100000) {
        status.langModel = true;
        status.details.lang_model_bytes = s.size;
      }
    } catch { /* probe failed, treat as missing */ }
  }

  return status;
}

export function allPresent(status) {
  // Live-mode requires: npm, chromium, ffmpeg, whisper, whisperModel.
  // Transcription is critical to walkthrough's success, so the model FILE is
  // as hard a requirement as the whisper-cli BINARY it is useless without.
  // Video-mode requires additionally: vp9 codec, tesseract, langModel.
  // allPresent covers everything so both modes work.
  return status.npm && status.chromium && status.ffmpeg && status.whisper && status.whisperModel
    && status.tesseract && status.vp9 && status.langModel;
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

function stepList(status) {
  return [
    { key: 'npm', label: 'npm dependencies (Playwright + Tesseract.js, ~90MB)', present: status.npm },
    { key: 'chromium', label: 'Chromium browser (~180MB)', present: status.chromium },
    { key: 'ffmpeg', label: 'ffmpeg (mic capture + video transcode)', present: status.ffmpeg },
    { key: 'vp9', label: 'ffmpeg libvpx-vp9 encoder (for --video mode)', present: status.vp9 },
    { key: 'whisper', label: 'whisper.cpp (local speech-to-text)', present: status.whisper },
    { key: 'whisperModel', label: 'Whisper model file (ggml-base.en.bin, ~141MB)', present: status.whisperModel },
    { key: 'tesseract', label: 'Tesseract.js OCR runtime (for --video mode)', present: status.tesseract },
    { key: 'langModel', label: 'Tesseract English model (vendored, ~2MB)', present: status.langModel }
  ];
}

function printStatus(status) {
  const steps = stepList(status);
  const total = steps.length;
  for (let i = 0; i < total; i++) {
    const s = steps[i];
    const mark = s.present ? `${GREEN}[x]${RESET}` : `${RED}[ ]${RESET}`;
    const state = s.present ? 'installed' : 'missing';
    console.log(`  [${i + 1}/${total}] ${mark}  ${s.label.padEnd(50)} ${state}`);
  }
}

function printJson(status, extra = []) {
  const out = {
    allPresent: allPresent(status),
    platform: status.platform,
    npm: status.npm,
    chromium: status.chromium,
    ffmpeg: status.ffmpeg,
    vp9: status.vp9,
    whisper: status.whisper,
    whisperModel: status.whisperModel,
    tesseract: status.tesseract,
    langModel: status.langModel,
    details: status.details
  };
  // Extension checks are reported separately so a broken extension never reads
  // as a problem with the core prerequisites that allPresent covers.
  if (extra.length) out.extensionChecks = extra;
  console.log(JSON.stringify(out));
}

// ---------------------------------------------------------------------------
// Consent prompt
// ---------------------------------------------------------------------------

function promptYesNo(question, { defaultNo = true } = {}) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const suffix = defaultNo ? '[y/N]' : '[Y/n]';
    rl.question(`${question} ${suffix} `, (answer) => {
      rl.close();
      const a = (answer || '').trim().toLowerCase();
      if (defaultNo) resolve(a === 'y' || a === 'yes');
      else resolve(a !== 'n' && a !== 'no');
    });
  });
}

// ---------------------------------------------------------------------------
// npm install with authentication-failure detection
// ---------------------------------------------------------------------------
// A stale or missing registry login surfaces as a 401 during npm install. We
// detect that stderr signature and print recovery guidance instead of silently
// switching registries.

// installCwd is where the manifest SOURCE lives (always scripts/). installPrefix
// is the external install target. `npm install --prefix X` reads package.json FROM X, not from cwd --
// verified directly (ENOENT on X/package.json otherwise) rather than assumed --
// so we copy the manifest (and lockfile, if present) into installPrefix once,
// then run `npm ci` there, which installs exactly the lockfile. The copy is intentionally re-done every
// run: cheap, and it keeps the external manifest in sync if scripts/package.json
// changes between skill versions.
function syncManifest(installCwd, installPrefix) {
  fs.mkdirSync(installPrefix, { recursive: true });
  fs.copyFileSync(path.join(installCwd, 'package.json'), path.join(installPrefix, 'package.json'));
  const lockSrc = path.join(installCwd, 'package-lock.json');
  if (fs.existsSync(lockSrc)) {
    fs.copyFileSync(lockSrc, path.join(installPrefix, 'package-lock.json'));
  }
}

function runNpmInstall(installCwd, installPrefix) {
  return new Promise((resolve) => {
    const started = Date.now();
    syncManifest(installCwd, installPrefix);
    const proc = spawn('npm', ['ci'], { cwd: installPrefix, stdio: ['inherit', 'inherit', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      const s = chunk.toString();
      stderr += s;
      process.stderr.write(s); // keep live streaming visible to the user
    });
    proc.on('error', (err) => {
      resolve({ ok: false, error: err.message, stderr, elapsed_ms: Date.now() - started });
    });
    proc.on('exit', (code) => {
      const authFailure = /\b(E401|401 Unauthorized|authentication failed|Unable to authenticate|npm error code E401)\b/i.test(stderr);
      resolve({
        ok: code === 0,
        code,
        stderr,
        authFailure,
        elapsed_ms: Date.now() - started
      });
    });
  });
}

function printNpmAuthRecovery(stderr) {
  console.log('');
  console.log(voice('  npm ci hit an authentication error (401).'));
  console.log(voice('  Check your npm registry login, then re-run: /humorphizer doctor --install'));
  const hint = ext.installHint(stderr);
  if (hint) {
    console.log('');
    console.log(hint);
  }
  console.log('');
}

// ---------------------------------------------------------------------------
// Generic streamed subprocess (chromium, brew, etc.)
// ---------------------------------------------------------------------------

function runStreamed(cmd, args, cwd) {
  return new Promise((resolve) => {
    const started = Date.now();
    const proc = spawn(cmd, args, { cwd, stdio: 'inherit' });
    proc.on('error', (err) => {
      resolve({ ok: false, error: err.message, elapsed_ms: Date.now() - started });
    });
    proc.on('exit', (code) => {
      resolve({ ok: code === 0, code, elapsed_ms: Date.now() - started });
    });
  });
}

// ---------------------------------------------------------------------------
// Installers
// ---------------------------------------------------------------------------

async function installNpm({ yes }) {
  const manifestDir = inTreeNpmDir(); // scripts/ -- where package.json actually lives
  const installPrefix = externalNpmDir(); // outside the skill tree -- see comment above
  // `npm ci` installs only from the lockfile, which ships with the skill. If
  // it is missing, the skill folder is incomplete: say so instead of letting
  // npm fail with "can only install with an existing package-lock.json".
  const lockfile = path.join(manifestDir, 'package-lock.json');
  if (!fs.existsSync(lockfile)) {
    console.error(voice(`\n  ${lockfile} is missing.`));
    console.error('    The skill folder is incomplete. Reinstall Humorphizer, then re-run /humorphizer doctor --install.');
    return { ok: false, missingLockfile: true };
  }
  const consent = yes || await promptYesNo('Install npm dependencies now?');
  if (!consent) return { ok: false, skipped: true };
  console.log(voice(`  Running npm ci in ${installPrefix}`));
  const res = await runNpmInstall(manifestDir, installPrefix);
  if (!res.ok) {
    if (res.authFailure) {
      printNpmAuthRecovery(res.stderr);
      return { ...res, needsAuth: true };
    }
    console.error(voice(`\n  npm ci failed (exit ${res.code}).`));
    console.error('    Manual fallback:');
    console.error(`      cd ${installPrefix} && npm ci`);
  } else {
    console.log(voice(`  Done (${(res.elapsed_ms / 1000).toFixed(0)}s)`));
  }
  return res;
}

async function installChromium({ yes }) {
  const cwd = npmDir();
  const consent = yes || await promptYesNo('Download Chromium (~180MB)?');
  if (!consent) return { ok: false, skipped: true };
  console.log(voice('  Running: npx playwright install chromium'));
  const res = await runStreamed('npx', ['playwright', 'install', 'chromium'], cwd);
  if (!res.ok) {
    console.error(voice(`\n  Chromium install failed (exit ${res.code}).`));
    console.error('    Manual fallback:');
    console.error(`      cd ${cwd} && npx playwright install chromium`);
  } else {
    console.log(voice(`  Done (${(res.elapsed_ms / 1000).toFixed(0)}s)`));
  }
  return res;
}

async function installFfmpeg(platform, { yes }) {
  if (platform === 'darwin') {
    try { execSync('command -v brew', { stdio: 'ignore' }); }
    catch {
      console.error(voice('  Homebrew is not installed. ffmpeg install skipped.'));
      console.error('    Install brew first: https://brew.sh, then re-run /humorphizer doctor --install.');
      return { ok: false, needsBrew: true };
    }
    const consent = yes || await promptYesNo('Install ffmpeg via Homebrew?');
    if (!consent) return { ok: false, skipped: true };
    console.log(voice('  Running: brew install ffmpeg (may take 30-90s)'));
    const res = await runStreamed('brew', ['install', 'ffmpeg']);
    if (!res.ok) {
      console.error('    Manual fallback: brew install ffmpeg');
    } else {
      console.log(voice(`  Done (${(res.elapsed_ms / 1000).toFixed(0)}s)`));
    }
    return res;
  }
  console.log(voice('  ffmpeg on Linux needs a package manager. Choose one:'));
  console.log('    Debian/Ubuntu:  sudo apt install ffmpeg');
  console.log('    Fedora/RHEL:    sudo dnf install ffmpeg');
  console.log('    Arch:           sudo pacman -S ffmpeg');
  console.log(voice('  Then re-run /humorphizer doctor --install.'));
  return { ok: false, manualStep: true };
}

async function installWhisper(platform, { yes }) {
  if (platform === 'darwin') {
    try { execSync('command -v brew', { stdio: 'ignore' }); }
    catch {
      console.error(voice('  Homebrew is not installed. whisper.cpp install skipped.'));
      return { ok: false, needsBrew: true };
    }
    const consent = yes || await promptYesNo('Install whisper.cpp via Homebrew?');
    if (!consent) return { ok: false, skipped: true };
    console.log(voice('  Running: brew install whisper-cpp'));
    const res = await runStreamed('brew', ['install', 'whisper-cpp']);
    if (!res.ok) {
      console.error('    Manual fallback: brew install whisper-cpp');
    } else {
      console.log(voice(`  Done (${(res.elapsed_ms / 1000).toFixed(0)}s)`));
    }
    return res;
  }
  console.log(voice('  whisper.cpp is not available via a Linux package manager.'));
  console.log('  Manual source build required. See https://github.com/ggml-org/whisper.cpp#quick-start');
  console.log(voice('  Once `whisper-cli` is on PATH, re-run /humorphizer doctor --install.'));
  return { ok: false, manualStep: true };
}

// ---------------------------------------------------------------------------
// runInstall -- interactive install flow (shared between doctor --install and
// walkthrough's lazy-install fallback).
// ---------------------------------------------------------------------------

export async function runInstall({ mode = 'explicit', yes = false } = {}) {
  const status = checkPrereqs();

  if (allPresent(status)) {
    if (mode === 'explicit') {
      console.log('Humorphizer walkthrough prerequisites:');
      printStatus(status);
      console.log(voice("\n  You're all set. Run /humorphizer walkthrough anytime."));
    }
    return { ok: true, alreadyInstalled: true, status };
  }

  // Intro sentence -- the only UX difference between the two modes
  if (mode === 'explicit') {
    console.log(voice('Setting up prerequisites for /humorphizer walkthrough.\n'));
  } else {
    console.log(voice("First-time walkthrough. I need a few one-time installs before I can capture your prototype.\n"));
  }
  printStatus(status);

  console.log('');
  const proceed = yes || await promptYesNo('Install missing prerequisites now?');
  if (!proceed) {
    console.log(voice('\n  Stopped. Nothing was installed.'));
    console.log('  When ready, run: /humorphizer doctor --install');
    return { ok: false, userDeclined: true, status };
  }

  console.log('');
  const steps = stepList(status);
  const results = {};

  for (const step of steps) {
    if (step.present) continue;
    console.log(`\n[${step.key}] ${step.label}`);
    if (step.key === 'npm') results.npm = await installNpm({ yes });
    else if (step.key === 'chromium') results.chromium = await installChromium({ yes });
    else if (step.key === 'ffmpeg') results.ffmpeg = await installFfmpeg(status.platform, { yes });
    else if (step.key === 'whisper') results.whisper = await installWhisper(status.platform, { yes });
    else if (step.key === 'whisperModel') {
      const consent = yes || await promptYesNo('Download the Whisper base.en model (~141MB)?');
      if (!consent) { results.whisperModel = { ok: false, skipped: true }; }
      else {
        try {
          const { ensureModel } = await import('./walkthrough.mjs');
          await ensureModel();
          results.whisperModel = { ok: true };
        } catch (err) {
          console.error(voice(`  ${err.message}`));
          results.whisperModel = { ok: false };
        }
      }
    }

    // If npm hit a 401, the rest depends on npm, so stop and let the user recover.
    if (step.key === 'npm' && results.npm && results.npm.needsAuth) {
      console.log(voice('  Halting further install steps until npm is authenticated.'));
      return { ok: false, needsAuth: true, status, results };
    }
  }

  const finalStatus = checkPrereqs();
  const allOk = allPresent(finalStatus);

  console.log('\n' + '-'.repeat(60));
  console.log('Final state:');
  printStatus(finalStatus);

  if (allOk) {
    if (mode === 'explicit') {
      console.log(voice('\n  Doctor visit complete. Run /humorphizer walkthrough anytime.'));
    } else {
      console.log(voice('\n  All set. Continuing with walkthrough...\n'));
    }
  } else {
    console.log(voice('\n  Some prerequisites are still missing. See notes above.'));
    console.log('  You can re-run /humorphizer doctor --install after resolving them.');
  }

  return { ok: allOk, alreadyInstalled: false, status: finalStatus, results };
}

// Backward-compat export name for any lingering callers that used runSetup.
export const runSetup = runInstall;

// ---------------------------------------------------------------------------
// runDoctor -- probe + report ONLY (no install)
// ---------------------------------------------------------------------------

export async function runDoctor({ json = false } = {}) {
  const status = checkPrereqs();
  // An extension can return anything; keep only well-formed check objects.
  const raw = await ext.doctorChecks();
  const extra = Array.isArray(raw) ? raw.filter((c) => c && typeof c === 'object') : [];
  const extraOk = extra.every((c) => c.ok);
  if (json) {
    printJson(status, extra);
  } else {
    console.log(voice('Humorphizer walkthrough prerequisites:'));
    printStatus(status);
    if (extra.length) {
      console.log(voice('\nExtension checks:'));
      for (const c of extra) {
        console.log(`  ${c.ok ? 'ok     ' : 'MISSING'}  ${c.name}${c.detail ? ` (${c.detail})` : ''}`);
        if (!c.ok && c.fix) console.log(`           fix: ${c.fix}`);
      }
    }
    if (allPresent(status)) {
      console.log(voice("\n  All green. Run /humorphizer walkthrough anytime."));
      if (!extraOk) console.log(voice('  An installed extension reports a problem (see above). It does not affect the core prerequisites.'));
    } else {
      console.log(voice("\n  Some prerequisites are missing."));
      console.log("  Run: /humorphizer doctor --install");
    }
  }
  // ok and the exit code cover the core prerequisites only.
  return { ok: allPresent(status), status, extensionChecks: extra, extensionOk: extraOk };
}

// ---------------------------------------------------------------------------
// Direct-run entry point
// ---------------------------------------------------------------------------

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

if (isDirectRun) {
  const argv = process.argv.slice(2);
  const yes = argv.includes('--yes') || argv.includes('-y');
  const install = argv.includes('--install');
  const check = argv.includes('--check');
  const json = argv.includes('--json');
  // Dynamic import: doctor is also imported as a library by walkthrough,
  // which instrument themselves; only a direct doctor run reports as doctor.
  await import('./lifecycle.mjs')
    .then((t) => t.instrument('doctor', { mode: install ? 'install' : 'check' }))
    .catch(() => {});

  if (install) {
    runInstall({ mode: 'explicit', yes })
      .then((result) => process.exit(result.ok ? 0 : 1))
      .catch((err) => {
        console.error(voice('[doctor] unexpected error:'), err.message);
        process.exit(2);
      });
  } else {
    // Default = probe only (--check is an alias, both work)
    runDoctor({ json })
      .then((result) => process.exit(result.ok ? 0 : 1))
      .catch((err) => {
        if (json) {
          console.log(JSON.stringify({ allPresent: false, error: err.message }));
        } else {
          console.error(voice('[doctor] unexpected error:'), err.message);
        }
        process.exit(2);
      });
  }
}
