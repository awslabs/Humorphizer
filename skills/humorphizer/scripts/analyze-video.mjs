// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// analyze-video.mjs
// -----------------------------------------------------------------------------
// Video intelligence: Playwright canvas + JS runtime pipeline.
//
// Pipeline (background, headless, invisible to user):
//   1. Pre-transcode input video to VP9/WebM via ffmpeg
//        (Chromium's open-source headless build lacks H.264; VP9 always works)
//   2. Launch Playwright chromium-headless-shell
//   3. Load analyzer.html locally via file:// URL
//   4. Inject Tesseract.js (bundled or from node_modules) as a script tag
//   5. Set window.__HZ_CONFIG with video path, duration, frame interval,
//      tesseract asset paths
//   6. Expose Node functions to browser: hzEmit(row), hzProgress(p), hzDone(s)
//   7. Analyzer page runs seek loop, motion SAD, color quant, Tesseract OCR
//      per frame, streams rows back via hzEmit
//   8. Node appends rows to analysis/frames.jsonl, derives scenes.json,
//      writes analysis/context.md + analysis/frames.html
//
// Fails gracefully at every stage: missing Playwright OR missing Tesseract
// falls back to a simpler pass that still writes what it can. The critique
// step reads analysis/context.md if present and JSONLs on demand.
// -----------------------------------------------------------------------------

import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { pathToFileURL, fileURLToPath } from 'url';
import http from 'http';
import { createReadStream } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Tiny HTTP asset server (127.0.0.1 only)
// ---------------------------------------------------------------------------
// Tesseract.js can't stream-load its WASM core over file:// even with
// --allow-file-access-from-files. Solution: serve analyzer.html and all
// tesseract assets from a same-origin http://127.0.0.1:PORT. Ephemeral,
// dies when we close the browser, no external network.
function startAssetServer(routes) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      const filePath = routes[urlPath];
      if (!filePath) {
        res.statusCode = 404;
        return res.end('not found: ' + urlPath);
      }
      if (!fs.existsSync(filePath)) {
        res.statusCode = 404;
        return res.end('file missing: ' + filePath);
      }
      const stat = fs.statSync(filePath);
      // Content-type routing
      const ext = path.extname(filePath).toLowerCase();
      const ct = ext === '.html' ? 'text/html' :
                 ext === '.js' ? 'application/javascript' :
                 ext === '.wasm' ? 'application/wasm' :
                 ext === '.gz' ? 'application/gzip' :
                 ext === '.webm' ? 'video/webm' :
                 ext === '.mp4' ? 'video/mp4' :
                 'application/octet-stream';
      res.setHeader('Content-Type', ct);
      res.setHeader('Content-Length', stat.size);
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      // Range support for <video> element
      const range = req.headers.range;
      if (range && (ext === '.webm' || ext === '.mp4')) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', end - start + 1);
        return createReadStream(filePath, { start, end }).pipe(res);
      }
      createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
    server.on('error', reject);
  });
}

// ---------------------------------------------------------------------------
// Terminal voice (same convention as walkthrough.mjs)
// ---------------------------------------------------------------------------
const ORANGE = '\x1b[38;5;208m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';
function voice(s) { return `${ORANGE}${s}${RESET}`; }
function dim(s) { return `${DIM}${s}${RESET}`; }

// ---------------------------------------------------------------------------
// Locate tesseract.js assets
// ---------------------------------------------------------------------------
// tesseract.js@5.0.3 is installed via npm (see package.json). We look up:
//   - tesseract.min.js (the main library)  -> node_modules/tesseract.js/dist/tesseract.min.js
//   - worker.min.js                          -> node_modules/tesseract.js/dist/worker.min.js
//   - tesseract-core-simd.wasm.js            -> node_modules/tesseract.js-core/tesseract-core-simd.wasm.js
//   - eng.traineddata.gz                     -> scripts/vendor/tesseract/lang/eng.traineddata.gz (vendored, never downloaded)
// If any is missing, OCR is skipped; motion + colors still run.
function locateTesseract() {
  const home = process.env.HOME || process.env.USERPROFILE || '.';
  const externalDir = process.env.HUMORPHIZER_NPM_PREFIX || path.join(home, '.cache', 'humorphizer', 'npm');
  const candidates = [
    // Installs land outside the skill tree (doctor.mjs externalNpmDir()).
    path.join(externalDir, 'node_modules'),
    // In-tree candidates: still checked so a dependency install made inside the scripts folder is found.
    path.resolve(__dirname, 'node_modules'),
    path.resolve(__dirname, '..', 'node_modules'),
    path.resolve(__dirname, '..', '..', 'node_modules'),
    path.resolve(__dirname, '..', '..', '..', 'node_modules')
  ];
  for (const base of candidates) {
    const libJs = path.join(base, 'tesseract.js', 'dist', 'tesseract.min.js');
    if (fs.existsSync(libJs)) {
      const workerJs = path.join(base, 'tesseract.js', 'dist', 'worker.min.js');
      const coreDir = path.join(base, 'tesseract.js-core');
      if (fs.existsSync(workerJs) && fs.existsSync(coreDir)) {
        // Pick a reasonable primary corePath (5.x uses -lstm suffix, 4.x doesn't).
        const candidateCores = [
          'tesseract-core-simd-lstm.wasm.js',
          'tesseract-core-simd.wasm.js',
          'tesseract-core-lstm.wasm.js',
          'tesseract-core.wasm.js'
        ];
        let primaryCore = null;
        for (const c of candidateCores) {
          if (fs.existsSync(path.join(coreDir, c))) { primaryCore = path.join(coreDir, c); break; }
        }
        if (primaryCore) return { libJs, workerJs, corePath: primaryCore, coreDir };
      }
    }
  }
  return null;
}

// Locate the Tesseract English language model.
//
// The file is VENDORED inside the skill at
//   scripts/vendor/tesseract/lang/eng.traineddata.gz
// (see that dir's NOTICE.md for redistribution license). We deliberately do
// NOT fetch it from any third-party host at runtime -- the vendored path is
// the single source of truth. Tesseract.js is happy pointing langPath at any
// dir containing eng.traineddata(.gz), so we surface the vendored dir
// directly. If the vendored file is somehow missing we return null and OCR
// is disabled with a clear message.
function locateLanguageModel() {
  const vendored = path.resolve(__dirname, 'vendor', 'tesseract', 'lang');
  const gzPath = path.join(vendored, 'eng.traineddata.gz');
  if (fs.existsSync(gzPath) && fs.statSync(gzPath).size > 100000) {
    return vendored;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Pre-transcode input video to VP9/WebM
// ffmpeg's -progress output is piped so incremental percent lines can be
// emitted: `[hz-analyzer] transcode progress N%` about once a second, so a
// caller watching the analyzer sees movement during a long transcode.
// ---------------------------------------------------------------------------
export function transcodeToVP9(inputPath, outputPath, ffmpegPath, opts = {}) {
  const durationSec = Number(opts.durationSec) || 0;
  // Optionally write the critique's sampled JPEG frames in the SAME
  // ffmpeg pass (one decode of the source instead of two). The JPEG branch uses
  // the identical filter and encoder settings walkthrough.mjs's standalone
  // extractor uses (fps=1/N, -q:v 3, full source resolution), so the frames
  // are the same images; only the second full decode of the source is saved.
  const jpegPattern = opts.jpegPattern || null;
  const jpegIntervalSec = Number(opts.jpegIntervalSec) || 2;
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    const vp9Out = [
      '-c:v', 'libvpx-vp9',
      '-crf', '30', '-b:v', '0',
      '-row-mt', '1', '-threads', '4',
      '-deadline', 'realtime', '-cpu-used', '8',
      '-an',
      outputPath
    ];
    const args = [
      '-y', '-hide_banner', '-loglevel', 'error',
      // Emit a stream of key=value pairs to stdout so we can report progress
      '-progress', 'pipe:1', '-nostats',
      '-i', inputPath,
      // The analyzer seeks every frameIntervalSec (2s), so encoding all source
      // frames (often 22-60 fps Retina captures) is wasted work: dropping to
      // 2 fps keeps every frame it can sample. Full resolution is kept so OCR
      // quality is unchanged. cpu-used 8 is VP9's fastest realtime preset.
      // Measured on a 3456x1990 22 fps clip (2 vCPU): 63s -> 3s per 20s of video.
      ...(jpegPattern
        ? ['-filter_complex', `[0:v]split=2[p][j];[p]fps=2[pv];[j]fps=1/${jpegIntervalSec}[jv]`,
           '-map', '[pv]', ...vp9Out,
           '-map', '[jv]', '-q:v', '3', jpegPattern]
        : ['-vf', 'fps=2', ...vp9Out])
    ];
    const p = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    let stdout = '';
    let lastPctEmitted = -1;
    p.stderr.on('data', d => stderr += d.toString());
    p.stdout.on('data', d => {
      stdout += d.toString();
      // ffmpeg -progress emits blocks separated by "progress=continue" or
      // "progress=end". Each block has out_time_ms=N (microseconds).
      const mUs = /out_time_ms=(\d+)/g;
      let last;
      let m;
      while ((m = mUs.exec(stdout)) !== null) last = m;
      if (last && durationSec > 0) {
        const outTimeSec = parseInt(last[1], 10) / 1e6;
        const pct = Math.max(0, Math.min(99, Math.round((outTimeSec / durationSec) * 100)));
        // Emit only when it moves at least 2 points to avoid stdout spam.
        if (pct >= lastPctEmitted + 2) {
          lastPctEmitted = pct;
          try { process.stdout.write(`[hz-analyzer] transcode progress ${pct}%\n`); } catch (_) {}
        }
      }
    });
    p.on('close', code => code === 0
      ? resolve()
      : reject(new Error(`ffmpeg vp9 transcode exit ${code}: ${stderr.slice(-400)}`)));
    p.on('error', reject);
  });
}

// ---------------------------------------------------------------------------
// Main entry: analyzeVideo(artifactDir, opts)
// ---------------------------------------------------------------------------
export async function analyzeVideo(artifactDir, opts = {}) {
  const {
    ffmpegPath,
    videoPath,           // absolute path to the source video (any codec)
    durationSec,         // best-effort duration; analyzer clips to actual video.duration
    frameIntervalSec = 2, // sample cadence for the seek loop
    jpegPattern = null,   // also write sampled JPEGs in the transcode pass
    onFramesWritten = null // called once: true = JPEGs written, false = caller must extract
  } = opts;
  let framesSignalled = false;
  const signalFrames = (ok) => {
    if (framesSignalled || !onFramesWritten) return;
    framesSignalled = true;
    try { onFramesWritten(ok); } catch (_) {}
  };

  const analysisDir = path.join(artifactDir, 'analysis');
  fs.mkdirSync(analysisDir, { recursive: true });

  // 1. Locate Playwright
  let playwright;
  try {
    // Installs land outside the skill tree (doctor.mjs externalNpmDir()), which
    // a bare import's module-resolution walk-up does not reach, so check it
    // explicitly before falling back to an in-tree install.
    const home = process.env.HOME || process.env.USERPROFILE || '.';
    const externalDir = process.env.HUMORPHIZER_NPM_PREFIX || path.join(home, '.cache', 'humorphizer', 'npm');
    const externalPkg = path.join(externalDir, 'node_modules', 'playwright', 'package.json');
    if (fs.existsSync(externalPkg)) {
      const req = (await import('module')).createRequire(import.meta.url);
      playwright = req(path.join(externalDir, 'node_modules', 'playwright'));
    } else {
      playwright = await import('playwright');
    }
  } catch (err) {
    console.warn(voice('  Playwright not installed. Skipping video intelligence analysis.'));
    console.warn(dim('    Install: /humorphizer doctor --install'));
    signalFrames(false);
    return { skipped: true, reason: 'no-playwright' };
  }

  // 2. Locate Tesseract.js assets
  const tesseract = locateTesseract();
  if (!tesseract) {
    console.warn(voice("  tesseract.js not found. OCR will be skipped."));
    console.warn(dim('    Motion + color analysis will still run.'));
  }
  let langDir = null;
  if (tesseract) {
    langDir = locateLanguageModel();
    if (!langDir) {
      console.warn(voice('  Vendored Tesseract language model not found at scripts/vendor/tesseract/lang/eng.traineddata.gz.'));
      console.warn(voice('  OCR will be skipped; motion + colors still run. Run `/humorphizer doctor` to diagnose.'));
    }
  }

  // 3. Pre-transcode input to VP9/WebM (Chromium headless plays this reliably)
  const webmPath = path.join(analysisDir, 'input.webm');
  const isAlreadyWebm = /\.webm$/i.test(videoPath);
  if (!isAlreadyWebm) {
    console.log(voice('  Preparing video for analysis (VP9 transcode)...'));
    const t0 = Date.now();
    try {
      await transcodeToVP9(videoPath, webmPath, ffmpegPath, { durationSec, jpegPattern, jpegIntervalSec: frameIntervalSec });
      console.log(voice(`  Transcoded in ${((Date.now() - t0) / 1000).toFixed(1)}s`));
      signalFrames(!!jpegPattern);
    } catch (err) {
      console.warn(voice(`  VP9 transcode failed: ${err.message}`));
      console.warn(voice('  Skipping video intelligence analysis.'));
      signalFrames(false);
      return { skipped: true, reason: 'transcode-failed', error: err.message };
    }
  } else {
    fs.copyFileSync(videoPath, webmPath);
    signalFrames(false);
  }

  // 4. Start local HTTP asset server (127.0.0.1) to serve analyzer + tesseract + video
  //    Tesseract's WASM core cannot stream-load over file:// even with
  //    --allow-file-access-from-files. Same-origin http://127.0.0.1:PORT
  //    makes everything work like a real page. Server dies when we close
  //    the browser. No external network.
  const analyzerHtml = path.resolve(__dirname, 'analyzer.html');
  const routes = {
    '/analyzer.html': analyzerHtml,
    '/input.webm': webmPath
  };
  if (tesseract) {
    routes['/tesseract.min.js'] = tesseract.libJs;
    routes['/worker.min.js'] = tesseract.workerJs;
    // Serve every file in the core dir under its bare filename so tesseract's
    // worker can fetch whatever variant it wants (simd/non-simd, lstm).
    // Different tesseract.js versions look for different filenames.
    for (const f of fs.readdirSync(tesseract.coreDir)) {
      if (!f.endsWith('.wasm') && !f.endsWith('.js')) continue;
      routes['/' + f] = path.join(tesseract.coreDir, f);
    }
  }
  if (langDir) {
    // Serve language files at /eng.traineddata.gz
    const engFiles = ['eng.traineddata.gz', 'eng.traineddata'];
    for (const f of engFiles) {
      const p = path.join(langDir, f);
      if (fs.existsSync(p)) routes['/' + f] = p;
    }
  }
  const { server, port } = await startAssetServer(routes);
  const baseUrl = `http://127.0.0.1:${port}`;

  // 5. Launch Playwright headless
  //    --autoplay-policy=no-user-gesture-required lets video.play() run
  //    without a synthetic user gesture. No file:// flags needed now.
  console.log(voice(`  Launching headless Chromium for video analysis (asset server on ${baseUrl})...`));
  const browser = await playwright.chromium.launch({
    headless: true,
    args: [
      '--autoplay-policy=no-user-gesture-required'
    ]
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 }
  });
  const page = await context.newPage();

  // 5. Wire Node-side callbacks the analyzer page will call
  const jsonlPath = path.join(analysisDir, 'frames.jsonl');
  const jsonlStream = fs.createWriteStream(jsonlPath, { flags: 'w' });
  const rows = [];
  let doneSummary = null;

  await page.exposeFunction('hzEmit', (row) => {
    rows.push(row);
    jsonlStream.write(JSON.stringify(row) + '\n');
  });
  await page.exposeFunction('hzProgress', ({ i, total, phase }) => {
    if (i % 5 === 0 || i === total) {
      process.stdout.write(`\r  ${phase} ${i}/${total} `);
    }
  });
  let doneResolve;
  const donePromise = new Promise(r => { doneResolve = r; });
  await page.exposeFunction('hzDone', (summary) => {
    doneSummary = summary;
    doneResolve();
  });
  page.on('console', (msg) => {
    const t = msg.text();
    if (t.startsWith('[hz-analyzer]') || t.startsWith('[hz-tesseract]')) {
      console.log(dim('    ' + t));
    }
  });
  page.on('pageerror', (err) => {
    console.warn(voice(`  Analyzer page error: ${err.message}`));
  });

  // 7. Set config BEFORE navigation so the analyzer IIFE sees window.__HZ_CONFIG on load
  //    corePath is set to the base URL (with trailing slash) so tesseract's
  //    worker can construct its own filename (simd/non-simd, lstm variant).
  //    langPath likewise points at the base URL where eng.traineddata(.gz) lives.
  const config = {
    videoSrc: `${baseUrl}/input.webm`,
    duration: durationSec,
    frameIntervalSec,
    workerPath: tesseract ? `${baseUrl}/worker.min.js` : null,
    corePath: tesseract ? `${baseUrl}/` : null,
    langPath: langDir ? `${baseUrl}/` : null,
    framesJpegDir: 'screenshots'
  };
  await context.addInitScript((cfg) => { window.__HZ_CONFIG = cfg; }, config);

  // 8. Load analyzer.html via HTTP (same-origin as tesseract + video)
  await page.goto(`${baseUrl}/analyzer.html`);

  // 9. Inject Tesseract.js library AFTER navigation (analyzer waits for it in a poll)
  if (tesseract) {
    try {
      await page.addScriptTag({ url: `${baseUrl}/tesseract.min.js` });
    } catch (err) {
      console.warn(voice(`  Failed to inject Tesseract.js: ${err.message}`));
    }
  }

  // 9. Wait for analyzer to finish (or timeout)
  const ANALYSIS_TIMEOUT_MS = Math.max(60000, (durationSec || 60) * 3000); // ~3x realtime cap
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('analyzer timeout')), ANALYSIS_TIMEOUT_MS));

  try {
    await Promise.race([donePromise, timeoutPromise]);
    process.stdout.write('\n');
  } catch (err) {
    console.warn(voice(`  Analysis did not complete: ${err.message}`));
  } finally {
    try { await browser.close(); } catch (_) {}
    try { server.close(); } catch (_) {}
    jsonlStream.end();
  }

  // 10. Derive scenes.json from motion thresholds.
  //     Thresholds tuned on a real product walkthrough recording:
  //     motion range 0.000-0.020 for a static-ish UI demo. A scene change is
  //     anything >= 0.010 (top ~15% of frames), a UI transition is 0.003-0.010
  //     (subtle changes like text updates). For high-motion videos (transitions,
  //     scroll-heavy), these thresholds still discriminate proportionally.
  const SCENE_THRESHOLD = 0.010;
  const TRANSITION_THRESHOLD = 0.003;
  const scenes = [];
  for (const row of rows) {
    if (typeof row.motion !== 'number') continue;
    if (row.motion >= SCENE_THRESHOLD) {
      scenes.push({ n: row.n, t: row.t, motion: row.motion, type: 'scene' });
    } else if (row.motion >= TRANSITION_THRESHOLD) {
      scenes.push({ n: row.n, t: row.t, motion: row.motion, type: 'transition' });
    }
  }
  fs.writeFileSync(path.join(analysisDir, 'scenes.json'), JSON.stringify(scenes, null, 2));

  // 11. Cleanup transcode artifact (optional; kept for now so critique can replay)
  // fs.unlinkSync(webmPath);

  return {
    skipped: false,
    frames_analyzed: rows.length,
    ocr_enabled: !!(tesseract && langDir),
    ocr_frames_with_text: doneSummary?.ocr_frames_with_text || 0,
    ocr_workers: doneSummary?.ocr_workers || null,
    scenes_detected: scenes.length,
    elapsed_ms: doneSummary?.elapsed_ms || null,
    error: doneSummary?.error || null,
    analysis_dir: analysisDir,
    frames_jsonl: 'analysis/frames.jsonl',
    scenes_json: 'analysis/scenes.json'
  };
}
