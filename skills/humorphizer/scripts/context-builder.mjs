// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// context-builder.mjs
// -----------------------------------------------------------------------------
// Reads analysis/frames.jsonl + analysis/scenes.json + trace.json (transcript
// events) and writes:
//   - analysis/context.md   human-English prose summary, LLM-ingestible, ~2KB
//   - analysis/frames.html  browsable receipt showing each JPEG + its signals
//                           side-by-side so the user can eyeball analysis quality
//
// The prose in context.md is what critique reads first. JSONLs are drilled
// into on demand for provenance-heavy findings.
// -----------------------------------------------------------------------------

import fs from 'fs';
import path from 'path';

function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => { try { return JSON.parse(line); } catch { return null; } })
    .filter(Boolean);
}

function readJson(filePath, def = null) {
  if (!fs.existsSync(filePath)) return def;
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return def; }
}

// Format a timestamp in seconds as mm:ss
function fmtT(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Find the nearest transcript segment(s) to a given time (returns text or null)
function nearestSpeech(trace, tSec, windowMs = 3000) {
  const tMs = tSec * 1000;
  const hits = (trace || []).filter(e =>
    e.kind === 'speech' &&
    typeof e.t === 'number' &&
    typeof e.t_end === 'number' &&
    ((e.t <= tMs && e.t_end >= tMs) ||
     Math.abs(e.t - tMs) < windowMs ||
     Math.abs(e.t_end - tMs) < windowMs)
  );
  return hits.map(h => h.text).join(' ').trim();
}

// -----------------------------------------------------------------------------
// Detect adversarial failure signatures in OCR words per frame.
// This is the Skeptic's contribution: scan OCR output for red-flag text.
// Returns a list of flags per frame.
// -----------------------------------------------------------------------------
const FAILURE_PATTERNS = [
  { name: 'error', re: /\b(error|failed|failure|denied|invalid|timeout|expired)\b/i },
  { name: 'missing_auth', re: /\b(unauthori[sz]ed|forbidden|access denied|sign in|log in)\b/i },
  { name: 'not_found', re: /\b(not found|404|no results)\b/i },
  { name: 'stale', re: /(\d+)\s+(day|days|week|weeks|month|months)\s+ago/i }
];

function flagFrame(row) {
  const flags = [];
  const text = (row.ocr_text || '').toLowerCase();
  if (!text) return flags;
  for (const p of FAILURE_PATTERNS) {
    if (p.re.test(text)) {
      const m = text.match(p.re);
      flags.push({ name: p.name, matched: m ? m[0] : null });
    }
  }
  return flags;
}

// -----------------------------------------------------------------------------
// Main: buildContext(artifactDir) -> writes analysis/context.md + frames.html
// -----------------------------------------------------------------------------
export function buildContext(artifactDir) {
  const analysisDir = path.join(artifactDir, 'analysis');
  const framesJsonl = path.join(analysisDir, 'frames.jsonl');
  const scenesJson = path.join(analysisDir, 'scenes.json');

  const frames = readJsonl(framesJsonl);
  const scenes = readJson(scenesJson, []);
  const trace = readJson(path.join(artifactDir, 'trace.json'), []);
  const manifest = readJson(path.join(artifactDir, 'manifest.json'), {});

  if (frames.length === 0) {
    fs.writeFileSync(path.join(analysisDir, 'context.md'),
      '# Video Intelligence Context\n\nNo frames were analyzed (analysis was skipped or failed).\n');
    return { frames: 0, context_md: 'analysis/context.md' };
  }

  // Aggregate stats
  const ocrFrames = frames.filter(f => (f.ocr_word_count || 0) > 0).length;
  const flaggedFrames = frames.map(f => ({ frame: f, flags: flagFrame(f) })).filter(x => x.flags.length > 0);
  const motions = frames.map(f => f.motion || 0);
  const meanMotion = motions.reduce((a, b) => a + b, 0) / motions.length;
  const maxMotion = Math.max(...motions);

  // Palette across whole video: aggregate colors weighted by frequency
  const paletteAgg = new Map();
  for (const f of frames) {
    for (const c of (f.colors || [])) {
      paletteAgg.set(c.hex, (paletteAgg.get(c.hex) || 0) + (c.freq || 0));
    }
  }
  const paletteTop = [...paletteAgg.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([hex]) => hex);

  // -----------------------------------------------------------------
  // Build context.md in human English
  // -----------------------------------------------------------------
  const lines = [];
  lines.push('# Video Intelligence Context');
  lines.push('');
  lines.push(`This context is the machine-observed signal layer for the video walkthrough. It sits alongside the transcript. Findings in critique.md that cite \`frame_NNN\` / \`motion_event_id\` / \`ocr_text\` provenance are grounded in the data below and in the source \`analysis/frames.jsonl\`.`);
  lines.push('');
  lines.push('## Coverage');
  lines.push(`- Frames analyzed: ${frames.length}`);
  lines.push(`- OCR captured text on ${ocrFrames}/${frames.length} frames (${Math.round(ocrFrames/frames.length*100)}%)`);
  lines.push(`- Motion events detected: ${scenes.length} (${scenes.filter(s=>s.type==='scene').length} scene changes, ${scenes.filter(s=>s.type==='transition').length} UI transitions)`);
  lines.push(`- Mean per-frame motion: ${meanMotion.toFixed(3)} (peak: ${maxMotion.toFixed(3)})`);
  lines.push(`- Adversarial flags: ${flaggedFrames.length} frames match failure-signature patterns`);
  lines.push(`- Dominant palette across video: ${paletteTop.join('  ')}`);
  lines.push('');

  // -----------------------------------------------------------------
  // Section: motion events (top-N + narration co-locate)
  // -----------------------------------------------------------------
  lines.push('## Motion Events (what changed, when)');
  lines.push('');
  const topMotion = [...frames].sort((a,b) => (b.motion||0) - (a.motion||0)).slice(0, 10);
  if (topMotion.length === 0 || topMotion[0].motion === 0) {
    lines.push('_No meaningful motion detected across the video (mostly static screens)._');
  } else {
    for (const f of topMotion) {
      const speech = nearestSpeech(trace, f.t);
      const speechClip = speech ? ` — narration: "${speech.slice(0, 120)}${speech.length > 120 ? '...' : ''}"` : ' — silence at this moment';
      lines.push(`- **${fmtT(f.t)}** (frame ${f.n}, motion=${(f.motion||0).toFixed(3)})${speechClip}`);
    }
  }
  lines.push('');

  // -----------------------------------------------------------------
  // Section: adversarial flags
  // -----------------------------------------------------------------
  if (flaggedFrames.length > 0) {
    lines.push('## Adversarial Flags (potential failure signatures on screen)');
    lines.push('');
    lines.push('_These are frames where OCR detected text matching failure patterns (error / denied / not found / stale-timestamp). Critique MUST address any that the narration walks past unremarked._');
    lines.push('');
    for (const { frame, flags } of flaggedFrames.slice(0, 15)) {
      const flagList = flags.map(f => `\`${f.name}\`("${f.matched}")`).join(', ');
      const speech = nearestSpeech(trace, frame.t);
      lines.push(`- **${fmtT(frame.t)}** (frame ${frame.n}): ${flagList}`);
      if (speech) lines.push(`  narration nearby: "${speech.slice(0, 120)}${speech.length > 120 ? '...' : ''}"`);
      else lines.push(`  narration nearby: (silence)`);
    }
    lines.push('');
  }

  // -----------------------------------------------------------------
  // Section: OCR text-density heatmap
  // -----------------------------------------------------------------
  lines.push('## OCR Text Digest');
  lines.push('');
  lines.push('_Verbatim visible text at each frame the analyzer processed. Words below the confidence threshold (60) are dropped. Use this to cite what the UI actually SAID at any timestamp._');
  lines.push('');
  for (const f of frames) {
    if (!(f.ocr_words && f.ocr_words.length > 0)) continue;
    // Compact: join top words with spaces, cap at 200 chars per frame
    const wordStr = f.ocr_words.map(w => w.text).join(' ').slice(0, 200);
    if (!wordStr.trim()) continue;
    lines.push(`- **${fmtT(f.t)}** (frame ${f.n}): ${wordStr}`);
  }
  lines.push('');

  // -----------------------------------------------------------------
  // Section: how critique should use this
  // -----------------------------------------------------------------
  lines.push('## How Critique Should Use This');
  lines.push('');
  lines.push('- Every P0/P1 finding MUST cite at least 2 of: transcript segment (`t=<seconds>`), frame JPEG (`screenshots/NNN__frame_Ns.jpg`), motion event (`t=<seconds>` from the Motion Events list above), or OCR text (verbatim quote from the OCR Text Digest).');
  lines.push('- If an adversarial flag was detected and the narration walked past it, that is a critique-grade contradiction — call it out.');
  lines.push('- If motion peaks at a moment the narration was silent, ask: was that a magic moment the presenter under-celebrated?');
  lines.push('- Cite what you SEE in the frame JPEG (dominant color, visible text, UI state), not what you assume happened.');
  lines.push('');

  fs.writeFileSync(path.join(analysisDir, 'context.md'), lines.join('\n'));

  // -----------------------------------------------------------------
  // Also write frames.html viewer (browsable receipt)
  // -----------------------------------------------------------------
  const html = [];
  html.push('<!doctype html><html><head><meta charset="utf-8"><title>Humorphizer Frame Analysis</title>');
  html.push('<style>');
  html.push('body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;background:#0f1115;color:#e5e5e5;margin:0;padding:24px}');
  html.push('h1{margin:0 0 6px;font-weight:700;font-size:22px}');
  html.push('.meta{color:#9ca3af;margin-bottom:20px;font-size:13px}');
  html.push('.grid{display:grid;grid-template-columns:200px 1fr;gap:14px;max-width:1200px}');
  html.push('.row{background:#1a1d23;border:1px solid #262a30;border-radius:8px;overflow:hidden;grid-column:span 2;display:grid;grid-template-columns:200px 1fr}');
  html.push('.row.flagged{border-color:#f59e0b}');
  html.push('.row.scene{border-color:#22c55e}');
  html.push('.thumb{background:#000;display:flex;align-items:center;justify-content:center;padding:6px}');
  html.push('.thumb img{max-width:100%;max-height:150px;display:block}');
  html.push('.data{padding:12px 14px;font-size:12px;line-height:1.5}');
  html.push('.data .t{font-weight:700;color:#22c55e;font-family:monospace}');
  html.push('.data .motion{font-family:monospace}');
  html.push('.data .colors{display:inline-flex;gap:4px;vertical-align:middle;margin-left:4px}');
  html.push('.data .swatch{width:14px;height:14px;border-radius:3px;border:1px solid #333;display:inline-block}');
  html.push('.data .ocr{background:#0a0c10;padding:6px 8px;border-radius:4px;margin-top:6px;font-family:monospace;font-size:11px;color:#cbd5e1;white-space:pre-wrap}');
  html.push('.data .flags{margin-top:4px}');
  html.push('.data .flag{display:inline-block;background:#7c2d12;color:#fed7aa;padding:2px 6px;border-radius:3px;margin-right:4px;font-size:10px;text-transform:uppercase;letter-spacing:.05em}');
  html.push('.data .speech{color:#9ca3af;margin-top:4px;font-style:italic}');
  html.push('</style></head><body>');
  html.push(`<h1>Humorphizer Frame Analysis</h1>`);
  html.push(`<div class="meta">${frames.length} frames analyzed  |  ${ocrFrames} with OCR text  |  ${scenes.length} motion events  |  ${flaggedFrames.length} adversarial flags</div>`);
  html.push('<div class="grid">');
  for (const f of frames) {
    const flags = flagFrame(f);
    const isScene = scenes.find(s => s.n === f.n && s.type === 'scene');
    const cls = flags.length ? 'flagged' : (isScene ? 'scene' : '');
    const jpegRelToAnalysis = '../' + (f.frame_jpeg || '');
    const swatches = (f.colors || []).map(c => `<span class="swatch" style="background:${c.hex}" title="${c.hex} ${c.freq}"></span>`).join('');
    const words = (f.ocr_words || []).map(w => w.text).join(' ').slice(0, 400);
    const speech = nearestSpeech(trace, f.t);
    html.push(`<div class="row ${cls}">`);
    html.push(`<div class="thumb"><img src="${jpegRelToAnalysis}" alt="frame ${f.n}"></div>`);
    html.push(`<div class="data">`);
    html.push(`<div><span class="t">${fmtT(f.t)}</span> · frame ${f.n} · <span class="motion">motion=${(f.motion||0).toFixed(3)}</span> <span class="colors">${swatches}</span></div>`);
    if (words) html.push(`<div class="ocr">${escapeHtml(words)}</div>`);
    if (flags.length) html.push(`<div class="flags">${flags.map(fl => `<span class="flag">${fl.name}: ${escapeHtml(fl.matched)}</span>`).join('')}</div>`);
    if (speech) html.push(`<div class="speech">narration: ${escapeHtml(speech.slice(0, 200))}</div>`);
    html.push(`</div></div>`);
  }
  html.push('</div></body></html>');
  fs.writeFileSync(path.join(analysisDir, 'frames.html'), html.join('\n'));

  return {
    frames: frames.length,
    ocr_frames: ocrFrames,
    flagged_frames: flaggedFrames.length,
    scenes: scenes.length,
    context_md: 'analysis/context.md',
    frames_html: 'analysis/frames.html'
  };
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
