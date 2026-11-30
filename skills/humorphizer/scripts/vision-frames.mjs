#!/usr/bin/env node
// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// vision-frames.mjs
//
// Picks the key frames of a video walkthrough artifact for the vision pass and
// writes analysis/vision-plan.json. The critique then views exactly those
// frames as images, describes them neutrally with VISION_PROMPT, writes
// analysis/visual-notes.md, and only then scores.
//
// Frame count scales with the video (one frame per FRAMES_PER_SEC, 12-40) and
// coverage comes first:
//   1. an even spine across the timeline (first and last included) takes half
//      the budget
//   2. motion / scene event frames (hesitations first) are added
//      farthest-from-chosen first, skipping any closer than duration/(2*limit)
//      to a chosen frame, so a burst of early events cannot use up the budget
//   3. remaining slots go to the frame farthest from everything chosen
// Pass --max N to force a fixed cap.
//
// Usage: node vision-frames.mjs <artifactDir> [--max N]

import fs from 'node:fs';
import path from 'node:path';

// Prompt for the describer.
export const VISION_PROMPT =
  'You are the visual-evidence pass for a Humorphizer critique of a recorded product demo. ' +
  'For EACH frame, in order, write a section headed exactly "### <frame file> (<timestamp>s)" ' +
  'and describe what a reviewer sees that OCR text cannot convey: layout and hierarchy, what ' +
  'is visually emphasized, UI state (selected, loading, empty, error, disabled), where the AI ' +
  'or assistant surface is and how prominent it is, whether the human is being asked for ' +
  'judgment, and any change from the previous frame. Be concrete and factual, 3-6 sentences per ' +
  'frame. Do not score or critique. Never mention storage locations or file systems.';

// critique.md: opening more than ~40 frames in one context exceeds harness limits.
const MIN_FRAMES = 12;
const MAX_FRAMES = 40;
// One described frame per this many seconds of video.
const FRAMES_PER_SEC = 15;

const frameTime = (name) => {
  const m = /frame_(\d+(?:\.\d+)?)s/.exec(name);
  return m ? Number(m[1]) : null;
};

const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };

function eventTimes(art) {
  const out = [];
  for (const rel of ['analysis/scenes.json', 'scenes.json', 'analysis/motion.json', 'trace.json']) {
    const data = readJson(path.join(art, rel));
    if (!data) continue;
    const items = Array.isArray(data) ? data : (Object.values(data).find(Array.isArray) || []);
    for (const it of items) {
      if (!it || typeof it !== 'object') continue;
      const kind = String(it.type || it.kind || '').toLowerCase();
      for (const k of ['t', 't_start', 'time', 'timestamp', 'start']) {
        if (typeof it[k] === 'number') { out.push({ t: it[k], hes: kind.includes('hesitation') || kind.includes('pause') }); break; }
      }
    }
  }
  return out;
}

export function planFrames(art, { max = null } = {}) {
  const dir = path.join(art, 'screenshots');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /\.(jpe?g|png)$/i.test(f)).sort() : [];
  if (!files.length) throw new Error(`no frames under ${dir}`);
  let timed = files.map(f => ({ t: frameTime(f), f })).filter(x => x.t !== null);
  if (!timed.length) timed = files.map((f, i) => ({ t: i, f }));
  timed.sort((a, b) => a.t - b.t);

  const events = eventTimes(art);
  const nearest = (t) => timed.reduce((b, x) => (Math.abs(x.t - t) < Math.abs(b.t - t) ? x : b)).f;
  const time = new Map(timed.map((x) => [x.f, x.t]));
  const n = timed.length;
  const duration = timed.at(-1).t - timed[0].t;
  const limit = Math.min(max || Math.max(MIN_FRAMES, Math.min(MAX_FRAMES, Math.ceil(duration / FRAMES_PER_SEC))), n);

  const chosen = new Set([timed[0].f, timed.at(-1).f]);
  const gap = (f) => Math.min(...[...chosen].map((c) => Math.abs(time.get(f) - time.get(c))));

  const spine = Math.max(2, Math.floor(limit / 2));
  for (let k = 0; k < spine && chosen.size < limit; k++) chosen.add(timed[Math.round((k * (n - 1)) / (spine - 1))].f);

  // An event frame closer than this to one already chosen adds little, so a
  // burst of events in one stretch gets a frame or two, not the whole budget.
  const minGap = duration / (2 * limit);
  for (const hes of [true, false]) {
    // Sorted by time so ties break toward the earliest frame.
    const cands = new Set([...new Set(events.filter((e) => e.hes === hes).map((e) => nearest(e.t)))].sort((a, b) => time.get(a) - time.get(b)));
    for (const f of chosen) cands.delete(f);
    while (cands.size && chosen.size < limit) {
      const best = [...cands].reduce((a, b) => (gap(b) > gap(a) ? b : a));
      cands.delete(best);
      if (gap(best) >= minGap) chosen.add(best);
    }
  }

  while (chosen.size < limit) {
    const rest = timed.filter((x) => !chosen.has(x.f));
    if (!rest.length) break;
    chosen.add(rest.reduce((a, b) => (gap(b.f) > gap(a.f) ? b : a)).f);
  }

  const frames = [...chosen].sort((a, b) => (frameTime(a) ?? 0) - (frameTime(b) ?? 0))
    .map(f => ({ file: `screenshots/${f}`, t: frameTime(f) }));
  const plan = {
    total_frames: files.length,
    selected: frames.length,
    rule: max ? `fixed cap ${max}, coverage first` : `coverage first, one per ${FRAMES_PER_SEC}s (${MIN_FRAMES}-${MAX_FRAMES})`,
    // null when ANY frame name carries no timestamp. When some frames are timed,
    // the untimed ones never reach the pick, so a gap measured over the timed
    // frames would under-report the stretch that was never described.
    largest_gap_sec: files.some((f) => frameTime(f) === null) ? null : frames.reduce((g, x, i) => (i ? Math.max(g, x.t - frames[i - 1].t) : 0), 0),
    frames,
    prompt: VISION_PROMPT,
    output: 'analysis/visual-notes.md'
  };
  fs.mkdirSync(path.join(art, 'analysis'), { recursive: true });
  fs.writeFileSync(path.join(art, 'analysis', 'vision-plan.json'), JSON.stringify(plan, null, 2));
  return plan;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const art = args.find(a => !a.startsWith('--'));
  const mi = args.indexOf('--max');
  const max = mi >= 0 ? Number(args[mi + 1]) : null;
  if (!art) { console.error('usage: node vision-frames.mjs <artifactDir> [--max N]'); process.exit(2); }
  try {
    const p = planFrames(path.resolve(art), { max });
    console.log(`vision plan: ${p.selected}/${p.total_frames} frames (${p.rule}) -> analysis/vision-plan.json`);
  } catch (e) { console.error(`vision-frames: ${e.message}`); process.exit(1); }
}
