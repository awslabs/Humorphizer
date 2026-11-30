#!/usr/bin/env node
// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// humorphizer critique-results-window
//
// Opens a one-off dedicated Chromium window after a direct `/humorphizer
// critique` invocation (see critique.md Section 11a).
//
// Renders scripts/critique-results-ui.html with real critique data injected,
// serves it over a short-lived HTTP server bound to 127.0.0.1 on an
// ephemeral port (not file://, several environments block it), and opens it
// in its OWN Playwright-launched Chromium window, so the results window looks
// and behaves consistently with the rest of the skill instead of landing as
// just another tab in whatever the user's default browser is.
// Exits automatically once that window closes, or after an idle timeout, so
// no orphaned process lingers per critique.
//
// If a same-named .pdf does not already exist next to the .md, one is
// generated automatically (before the window opens) by rendering a styled
// HTML wrapper of the same parsed critique content through
// render-comparison-pdf.mjs's headless-Chromium HTML->PDF path.
//
// Usage:
//   node critique-results-window.mjs --critique-file <path-to-.md>   (primary path)
//   node critique-results-window.mjs --data <path-to-json>            (manual/advanced)
//   node critique-results-window.mjs --data -                        (reads JSON from stdin)
//
// --critique-file is the primary, mandatory-in-practice path: it parses the
// already-written critique markdown (the file Section 11 of critique.md just
// saved) directly, using the fixed section order that Section 11 guarantees
// (score line, verdict paragraph, numbered dimension walkthrough). No hand-
// authored JSON, no separate assembly step for the calling LLM to skip.
//
// --data (manual JSON) input shape (all paths absolute), unchanged for
// advanced/scripted use:
// {
//   "score": 5,
//   "verdictHtml": "...safe HTML fragment...",
//   "artifacts": [
//     { "kind": "md", "path": "/abs/.humorphizer/critique/<ts>__slug.md" },
//     { "kind": "pdf", "path": "/abs/.humorphizer/critique/<ts>__slug.pdf" }
//   ],
//   "dimensions": [
//     { "name": "Invested", "tone": "strong", "textHtml": "..." },
//     ...
//   ],
//   "targetProjectDir": "/abs/cwd",     // used for artifact labels; file actions accept only the listed artifacts
//   "version": "<skill version>"
// }
//
// Degrades gracefully: if the Chromium launch fails (no display, missing
// browser binary), prints the URL and exits 0 rather than failing the
// critique over this (per Section 11a point 4).

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
// Playwright resolves from the doctor install location first
// (~/.cache/humorphizer/npm, or HUMORPHIZER_NPM_PREFIX), which is outside
// Node's walk-up from this file, then from an install inside the scripts folder.
const { chromium } = await (async () => {
  const { createRequire } = await import('node:module');
  const nodePath = await import('node:path');
  const req = createRequire(import.meta.url);
  const home = process.env.HOME || process.env.USERPROFILE || '.';
  const prefix = process.env.HUMORPHIZER_NPM_PREFIX || nodePath.join(home, '.cache', 'humorphizer', 'npm');
  for (const c of [nodePath.join(prefix, 'node_modules', 'playwright'), 'playwright']) {
    try { const m = req(c); if (m && m.chromium) return m; } catch { /* try next */ }
  }
  throw new Error('Playwright not found. Run: /humorphizer doctor --install');
})();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IDLE_TIMEOUT_MS = 10 * 60 * 1000; // 10 min with no requests -> exit
const TEMPLATE_PATH = path.join(__dirname, 'critique-results-ui.html');

function parseArgs(argv) {
  const out = { data: null, critiqueFile: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--data') out.data = argv[++i];
    else if (argv[i] === '--critique-file') out.critiqueFile = argv[++i];
  }
  return out;
}

function readAllStdin() {
  return new Promise((resolve, reject) => {
    let buf = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (buf += c));
    process.stdin.on('end', () => resolve(buf));
    process.stdin.on('error', reject);
  });
}

// Escapes text for safe insertion into an HTML attribute/text position.
// The parsed markdown is trusted content (the critique this same run just
// wrote), but escaping is cheap insurance against a stray '<'/'&' in a
// finding's text breaking the results page's markup.
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Minimal inline-markdown-to-HTML: bold (**text**) and inline code
// (`text`) only, since that is what critique.md's own report format uses
// in verdict paragraphs and dimension walkthrough entries. Escapes first,
// so this cannot introduce unescaped HTML from the source text.
function mdInlineToHtml(s) {
  let out = escapeHtml(s);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  return out;
}

// Parses a critique markdown file into the same shape --data expects,
// using the fixed section order critique.md Section 11 guarantees:
//   1. "## Humorphism Score: N/10" (or "Humorphism Score\nN /10" chat-style)
//   2. Verdict paragraph (the next non-empty block of text)
//   3. Numbered dimension walkthrough ("1. **Name** -- text" per line/block)
// Falls back gracefully on anything it cannot confidently parse: an
// unparsed dimension list yields an empty dimensions array rather than a
// thrown error, since a best-effort results window beats no window at all.
function parseCritiqueMarkdown(mdPath) {
  const raw = fs.readFileSync(mdPath, 'utf8');
  const lines = raw.split(/\r?\n/);

  // 1. Score: first line matching "Humorphism Score" with a following or
  // same-line integer, e.g. "## Humorphism Score: 5/10" or "# Humorphism Score" + "5 /10" on the next non-empty line.
  let score = null;
  for (let i = 0; i < lines.length; i++) {
    if (/Humorphism Score/i.test(lines[i])) {
      const sameLine = /(\d+)\s*\/\s*10/.exec(lines[i]);
      if (sameLine) { score = parseInt(sameLine[1], 10); break; }
      for (let j = i + 1; j < Math.min(i + 4, lines.length); j++) {
        const m = /(\d+)\s*\/\s*10/.exec(lines[j]);
        if (m) { score = parseInt(m[1], 10); break; }
      }
      if (score !== null) break;
    }
  }

  // 2. Verdict paragraph: the first substantial paragraph (non-heading,
  // non-empty, longer than a few words) after the score line.
  //
  // Edge case: a score heading with trailing prose on the SAME line
  // ("## Humorphism Score: 4/10 This reads as...") must not be skipped as "a
  // heading" (it starts with '#'), or the verdict text riding along with it
  // is lost. Check for that residual text on the score line itself FIRST,
  // before falling through to the separate-paragraph scan below.
  let verdictHtml = '';
  const scoreLineIdx = lines.findIndex((l) => /Humorphism Score/i.test(l));
  if (scoreLineIdx >= 0) {
    const after = lines[scoreLineIdx].replace(/^#+\s*/, '').replace(/.*?\d+\s*\/\s*10/, '').trim();
    if (after.length > 20) verdictHtml = mdInlineToHtml(after);
  }
  if (!verdictHtml) {
    const searchFrom = scoreLineIdx >= 0 ? scoreLineIdx + 1 : 0;
    for (let i = searchFrom; i < lines.length; i++) {
      const t = lines[i].trim();
      if (!t || /^#/.test(t) || /^\d+\s*\/\s*10\s*$/.test(t)) continue;
      if (/^\d+\.\s/.test(t)) break; // hit the dimension list before finding prose
      if (t.length > 20) { verdictHtml = mdInlineToHtml(t); break; }
    }
  }

  // 3. Dimension walkthrough: numbered list entries "N. **Name** ... text"
  // for the eight known dimensions. Tone is inferred from language cues
  // ("strong"/weak" markers are not standardized in the report format, so
  // this is a best-effort heuristic, not authoritative) — default neutral.
  const KNOWN_DIMS = ['Invested', 'Aware', 'Discerning', 'Proactive', 'Adaptive', 'Trustworthy', 'Orchestrates attention', 'Empowered human'];
  const dimensions = [];
  const dimLineRe = /^\d+\.\s+\*\*([^*]+)\*\*\s*[-–—:]*\s*(.*)$/;
  for (const line of lines) {
    const t = line.trim();
    const m = dimLineRe.exec(t);
    if (!m) continue;
    // The bold span is either just the name ("**Invested**") or the name plus
    // a headline ("**Invested: it leads with ... there.**"). Split on the
    // first colon and keep the headline as the lead of the entry text.
    const bold = m[1].trim();
    const colon = bold.indexOf(':');
    const name = (colon >= 0 ? bold.slice(0, colon) : bold).trim();
    if (!KNOWN_DIMS.some((d) => d.toLowerCase() === name.toLowerCase())) continue;
    const headline = colon >= 0 ? bold.slice(colon + 1).trim() : '';
    const body = m[2].trim();
    const rest = headline ? `**${headline}** ${body}`.trim() : body;
    let tone = 'neutral';
    // Judge tone from the headline when there is one: it carries the verdict,
    // while the body is evidence that mentions both sides.
    const verdict = headline || rest;
    if (/\b(weak|gap|missing|overreach|shortfall|but|not|only|stops|waited|waits|no\b.*(channel|signal))\b/i.test(verdict)) tone = 'weak';
    else if (rest.length > 0) tone = 'strong';
    dimensions.push({ name, tone, textHtml: mdInlineToHtml(rest) });
  }

  return { score, verdictHtml, dimensions };
}

// Builds a minimal, styled, self-contained HTML wrapper of a critique's
// full raw markdown content, suitable for render-comparison-pdf.mjs's
// headless-Chromium HTML->PDF path. Not the fixed dark-theme results-window
// template (that's for on-screen viewing) -- this is a print-oriented light
// document, since a PDF meant to be read/printed should not force a dark
// background. Wraps the raw markdown body in <pre>-adjacent formatting: full
// fidelity (every section, not just the top-half summary the results window
// shows) without needing a full Markdown renderer dependency.
function buildPrintableHtmlFromMarkdown(rawMarkdown, title) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // Light markdown-to-HTML: headings, bold, inline code, horizontal rules,
  // numbered/bulleted lists, and paragraphs. Deliberately not a full
  // CommonMark implementation -- critique.md's report format only uses this
  // subset, and a heavier dependency is not worth adding for a PDF export.
  const lines = rawMarkdown.split(/\r?\n/);
  const htmlLines = [];
  let inList = null; // 'ol' | 'ul' | null
  function closeList() {
    if (inList) { htmlLines.push(`</${inList}>`); inList = null; }
  }
  for (const raw of lines) {
    const line = raw.replace(/\r$/, '');
    const t = line.trim();
    if (!t) { closeList(); continue; }
    if (/^---+$/.test(t)) { closeList(); htmlLines.push('<hr>'); continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(t);
    if (h) { closeList(); const lvl = h[1].length + 1; htmlLines.push(`<h${lvl}>${inlineMd(h[2])}</h${lvl}>`); continue; }
    const ol = /^\d+\.\s+(.*)$/.exec(t);
    if (ol) {
      if (inList !== 'ol') { closeList(); htmlLines.push('<ol>'); inList = 'ol'; }
      htmlLines.push(`<li>${inlineMd(ol[1])}</li>`);
      continue;
    }
    const ul = /^[-*]\s+(.*)$/.exec(t);
    if (ul) {
      if (inList !== 'ul') { closeList(); htmlLines.push('<ul>'); inList = 'ul'; }
      htmlLines.push(`<li>${inlineMd(ul[1])}</li>`);
      continue;
    }
    closeList();
    htmlLines.push(`<p>${inlineMd(t)}</p>`);
  }
  closeList();
  function inlineMd(s) {
    let out = esc(s);
    out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
    return out;
  }
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${esc(title)}</title>
<style>
  @page { margin: 0.9in 1in; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; color: #1a1a1a; line-height: 1.55; font-size: 12.5px; max-width: 680px; margin: 0 auto; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 28px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  h3 { font-size: 14px; margin: 18px 0 6px; }
  h4 { font-size: 12.5px; margin: 14px 0 4px; }
  p { margin: 0 0 10px; }
  code { background: #f0f0f0; padding: 1px 5px; border-radius: 3px; font-size: 0.92em; }
  hr { border: none; border-top: 1px solid #ddd; margin: 24px 0; }
  ol, ul { margin: 0 0 12px; padding-left: 22px; }
  li { margin-bottom: 6px; }
  strong { color: #0a0a0a; }
</style>
</head><body>
${htmlLines.join('\n')}
</body></html>`;
}

// Skill version label for the results window header, read from version.json.
function skillVersion() {
  try {
    const v = JSON.parse(fs.readFileSync(path.join(__dirname, 'version.json'), 'utf8')).version;
    return v ? `v${v}` : '';
  } catch (_) {
    return '';
  }
}

// Renders a PDF from the critique's raw markdown via render-comparison-pdf.mjs
// (a headless-Chromium HTML->PDF path), writing it next to the source .md. Synchronous from
// the caller's perspective (returns a Promise) so it can complete before
// the results window opens and lists the PDF as an artifact.
async function generatePdfFromCritique(mdPath, rawMarkdown) {
  const pdfPath = mdPath.replace(/\.md$/i, '.pdf');
  const htmlPath = mdPath.replace(/\.md$/i, '.print.html');
  const title = path.basename(mdPath, '.md');
  fs.writeFileSync(htmlPath, buildPrintableHtmlFromMarkdown(rawMarkdown, title));
  const renderScript = path.join(__dirname, 'render-comparison-pdf.mjs');
  await new Promise((resolve, reject) => {
    const child = spawn('node', [renderScript, htmlPath, pdfPath], { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('close', (code) => {
      // Clean up the intermediate HTML regardless of outcome -- it's a
      // build artifact for the PDF render, not something a user needs to
      // see or that should show up as a third artifact row.
      try { fs.unlinkSync(htmlPath); } catch (_) {}
      if (code === 0) resolve(pdfPath);
      else reject(new Error(stderr.trim() || ('render exited ' + code)));
    });
    child.on('error', (err) => { try { fs.unlinkSync(htmlPath); } catch (_) {} reject(err); });
  });
  return pdfPath;
}

async function buildDataFromCritiqueFile(critiqueFilePath) {
  const resolved = path.resolve(critiqueFilePath);
  if (!fs.existsSync(resolved)) {
    console.error('critique file not found:', resolved);
    process.exit(1);
  }
  const rawMarkdown = fs.readFileSync(resolved, 'utf8');
  const parsed = parseCritiqueMarkdown(resolved);

  // targetProjectDir is the base for the artifact labels. The
  // critique file's own containing .humorphizer/critique/ directory's
  // grandparent is the project root (<cwd>/.humorphizer/critique/<file>).
  const critiqueDir = path.dirname(resolved);
  const humorphizerDir = path.dirname(critiqueDir);
  const targetProjectDir = path.basename(humorphizerDir) === '.humorphizer' ? path.dirname(humorphizerDir) : humorphizerDir;

  // The results template requires dirLabel + fileLabel per artifact (it
  // renders them directly, with no fallback). dirLabel is the artifact's
  // parent directory relative to targetProjectDir (falling back to the
  // absolute parent if the artifact somehow isn't under it), always with a
  // trailing slash to match the template's own sample-data convention;
  // fileLabel is just the basename.
  function labelsFor(absPath) {
    const dir = path.dirname(absPath);
    const rel = dir.startsWith(targetProjectDir + path.sep) ? dir.slice(targetProjectDir.length + 1) : dir;
    const dirLabel = (rel.length ? rel : dir) + path.sep;
    return { dirLabel, fileLabel: path.basename(absPath) };
  }

  const artifacts = [{ kind: 'md', path: resolved, ...labelsFor(resolved) }];
  const pdfPath = resolved.replace(/\.md$/i, '.pdf');
  if (!fs.existsSync(pdfPath)) {
    // Generate the PDF now, before the results window opens, so a plain
    // critique run lists both the .md and a formatted document a reader can
    // open. Both artifact rows are always present.
    try {
      console.log('[critique-results-window] generating PDF...');
      await generatePdfFromCritique(resolved, rawMarkdown);
    } catch (err) {
      console.error('[critique-results-window] PDF generation failed, continuing with markdown only:', err.message);
    }
  }
  if (fs.existsSync(pdfPath)) artifacts.push({ kind: 'pdf', path: pdfPath, ...labelsFor(pdfPath) });

  return {
    score: parsed.score,
    verdictHtml: parsed.verdictHtml,
    artifacts,
    dimensions: parsed.dimensions,
    targetProjectDir,
    version: skillVersion()
  };
}

async function loadData(argv) {
  const args = parseArgs(argv);
  if (args.critiqueFile) {
    return buildDataFromCritiqueFile(args.critiqueFile);
  }
  if (!args.data) {
    console.error('usage: critique-results-window.mjs --critique-file <path-to-.md>');
    console.error('   or: critique-results-window.mjs --data <path-to-json|->');
    process.exit(2);
  }
  let raw;
  if (args.data === '-') {
    raw = await readAllStdin();
  } else {
    if (!fs.existsSync(args.data)) {
      console.error('data file not found:', args.data);
      process.exit(1);
    }
    raw = fs.readFileSync(args.data, 'utf8');
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    console.error('invalid JSON input:', err.message);
    process.exit(1);
  }
  return data;
}

// The results page may only open or reveal the artifacts it lists. Paths are
// compared after resolving symlinks, so a link inside the critique folder
// can't point the opener somewhere else.
function realOrNull(p) {
  try { return fs.realpathSync(p); } catch (_) { return null; }
}

function buildArtifactAllowlist(artifacts) {
  const allowed = new Set();
  for (const a of artifacts || []) {
    if (!a || typeof a.path !== 'string' || !path.isAbsolute(a.path)) continue;
    const real = realOrNull(a.path);
    if (real) allowed.add(real);
  }
  return allowed;
}

function isAllowedArtifact(allowed, targetPath) {
  if (!targetPath || typeof targetPath !== 'string' || !path.isAbsolute(targetPath)) return false;
  const real = realOrNull(targetPath);
  return real !== null && allowed.has(real);
}

function tokensMatch(expected, given) {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c) => (d += c));
    req.on('end', () => resolve(d));
    req.on('error', reject);
  });
}

async function main() {
  const data = await loadData(process.argv.slice(2));
  const allowedArtifacts = buildArtifactAllowlist(data.artifacts);
  // Per-launch secret. The page sends it on every file action, and a page
  // from any other origin never sees it.
  const token = crypto.randomBytes(32).toString('hex');
  let port = 0;

  if (!fs.existsSync(TEMPLATE_PATH)) {
    console.error('template not found:', TEMPLATE_PATH);
    process.exit(1);
  }
  const templateHtml = fs.readFileSync(TEMPLATE_PATH, 'utf8');

  // Inject the real data as a <script> tag before the template's own
  // inline <script>, so window.__HZ_CRITIQUE_DATA__ is set before the
  // template's fallback-to-sample-data check runs.
  // Escape "<" so no string in the data (a file name, critique text) can
  // close the inline <script> early. "\u003c" is still valid JSON.
  const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
  const dataScript = `<script>window.__HZ_CRITIQUE_DATA__ = ${safeJson(data)}; window.__HZ_TOKEN__ = ${safeJson(token)};</script>`;
  const html = templateHtml.replace('</head>', `${dataScript}\n</head>`);

  let idleTimer = null;
  function resetIdleTimer() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      console.log('[critique-results-window] idle timeout reached, exiting.');
      server.close(() => process.exit(0));
    }, IDLE_TIMEOUT_MS);
    idleTimer.unref?.();
  }

  // Every request must name this server as its Host (defeats DNS rebinding).
  // File actions must also come from this server's own origin and carry the
  // per-launch token.
  function hostOk(req) {
    return req.headers.host === `127.0.0.1:${port}`;
  }
  function fileActionOk(req) {
    if (!hostOk(req)) return false;
    if (req.headers.origin !== `http://127.0.0.1:${port}`) return false;
    return tokensMatch(token, req.headers['x-hz-token']);
  }
  function deny(res, code, error) {
    res.writeHead(code, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error }));
  }

  const server = http.createServer(async (req, res) => {
    resetIdleTimer();
    try {
      if (!hostOk(req)) {
        deny(res, 403, 'forbidden');
        return;
      }
      if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
        return;
      }

      // Open a file in its OS-default app (Preview for .md/.pdf unless the
      // user has a different default handler registered).
      if (req.method === 'POST' && req.url === '/api/open') {
        if (!fileActionOk(req)) {
          deny(res, 403, 'forbidden');
          return;
        }
        const body = await readBody(req);
        let targetPath = '';
        try { targetPath = JSON.parse(body).path || ''; } catch (_) {}
        if (!isAllowedArtifact(allowedArtifacts, targetPath)) {
          deny(res, 400, 'path must be one of the artifacts listed on this page');
          return;
        }
        const opener = process.platform === 'darwin' ? 'open' : (process.platform === 'linux' ? 'xdg-open' : null);
        if (!opener) {
          res.writeHead(501, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'unsupported platform: ' + process.platform }));
          return;
        }
        try {
          const child = spawn(opener, [targetPath], { detached: true, stdio: 'ignore' });
          child.on('error', () => {}); // opener binary missing — /api/open already returned 200 optimistically below is wrong; guard instead
          child.unref();
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, opened: targetPath }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
        return;
      }

      // Reveal in Finder / file manager (secondary action — primary is
      // /api/open, since a hidden .humorphizer/ folder means reveal can
      // silently look like nothing happened if the user has hidden files off).
      if (req.method === 'POST' && req.url === '/api/reveal') {
        if (!fileActionOk(req)) {
          deny(res, 403, 'forbidden');
          return;
        }
        const body = await readBody(req);
        let targetPath = '';
        try { targetPath = JSON.parse(body).path || ''; } catch (_) {}
        if (!isAllowedArtifact(allowedArtifacts, targetPath)) {
          deny(res, 400, 'path must be one of the artifacts listed on this page');
          return;
        }
        try {
          let child;
          if (process.platform === 'darwin') {
            child = spawn('open', ['-R', targetPath], { detached: true, stdio: 'ignore' });
          } else if (process.platform === 'linux') {
            // No universal "select in file manager" verb on Linux; best
            // effort is opening the containing directory.
            child = spawn('xdg-open', [path.dirname(targetPath)], { detached: true, stdio: 'ignore' });
          } else {
            res.writeHead(501, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'unsupported platform: ' + process.platform }));
            return;
          }
          child.on('error', () => {});
          child.unref();
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, revealed: targetPath }));
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
        return;
      }

      res.writeHead(404);
      res.end('not found');
    } catch (err) {
      res.writeHead(500);
      res.end(err.message);
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
  const url = `http://127.0.0.1:${port}/`;
  resetIdleTimer();

  console.log(`[critique-results-window] serving at ${url}`);
  console.log('[critique-results-window] opening chromium window …');

  // Dedicated Playwright Chromium window, not the OS default-browser opener.
  // A results window that lands as just another tab among a dozen others is
  // hard to find, the same problem as the hidden .humorphizer/ folder this
  // feature exists to address: it should look and feel like it belongs to the
  // skill.
  let browser;
  try {
    browser = await chromium.launch({
      headless: false,
      args: ['--window-size=1080,1000']
    });
  } catch (err) {
    // Degrade gracefully (Section 11a point 4): no Chromium binary, no
    // display, or any other launch failure must never crash the process or
    // fail the critique. The server is still up; print the URL as a
    // fallback so it can be opened manually.
    console.log('[critique-results-window] chromium launch failed (' + err.message + '); URL above still works.');
    return;
  }
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  await page.goto(url);

  // The server's job ends when this window closes -- no reason to keep a
  // loopback HTTP server (or the idle timer) alive after the one thing it
  // was serving is gone. This also means the idle timeout above is really
  // a secondary safety net (a launch that succeeded but whose window the
  // user never brought to front), not the primary exit path.
  browser.on('disconnected', () => {
    if (idleTimer) clearTimeout(idleTimer);
    server.close(() => process.exit(0));
  });
}

main().catch((err) => {
  console.error('[critique-results-window] fatal:', err.message);
  process.exit(1);
});
