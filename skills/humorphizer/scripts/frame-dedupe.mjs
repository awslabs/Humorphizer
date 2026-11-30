// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// frame-dedupe.mjs
// -----------------------------------------------------------------------------
// Find pixel-identical runs among the sampled JPEGs the critic opens.
//
// Works at full resolution on screenshots/*.jpg themselves (NOT the analyzer's VP9 proxy, whose
// seek positions can lag the JPEG timestamps by a second or two). One ffmpeg
// pass in full-resolution grayscale measures, for each frame, the fraction of pixels
// that moved by more than PIXEL_DELTA levels versus the previous frame. A frame
// is a duplicate only while BOTH that step and the running total since the run's
// first frame stay at or below MAX_CHANGED (~9 pixels), so a slow fade cannot
// creep past the bound. Any failure means "no duplicates" (the safe direction).
//
// Output: analysis/frame-dups.json  { "<n>": <representative n>, ... }
// -----------------------------------------------------------------------------

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PIXEL_DELTA = 16;
const MAX_CHANGED = 0.00001; // ~9 pixels on a 1280x732 frame

export function dedupeFrames(artifactDir, ffmpegPath, screenshots) {
  return new Promise((resolve) => {
    const out = path.join(artifactDir, 'analysis', 'frame-dups.json');
    const done = (dups) => {
      try { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(dups, null, 2)); } catch (_) {}
      resolve(dups);
    };
    const frames = (screenshots || []).slice().sort((a, b) => a.n - b.n);
    if (frames.length < 2 || !ffmpegPath) return done({});
    // concat demuxer list keeps exact order without relying on glob support
    const list = path.join(artifactDir, 'analysis', '_dedupe_list.txt');
    fs.mkdirSync(path.dirname(list), { recursive: true });
    fs.writeFileSync(list, frames.map(f => `file '${path.join(artifactDir, f.path).replace(/'/g, "'\\''")}'\nduration 1`).join('\n') + '\n');
    const args = ['-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
      '-vf', `format=gray,tblend=all_mode=difference,lut=y='if(gt(val,${PIXEL_DELTA}),255,0)',signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-`,
      '-f', 'null', '-'];
    const p = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    p.stdout.on('data', d => { stdout += d.toString(); });
    p.on('error', () => { try { fs.unlinkSync(list); } catch (_) {} done({}); });
    p.on('close', (code) => {
      try { fs.unlinkSync(list); } catch (_) {}
      const fr = [...stdout.matchAll(/YAVG=([\d.]+)/g)].map(m => parseFloat(m[1]) / 255);
      // tblend emits one value per frame from the 2nd onward (frame k+1 vs k).
      if (code !== 0 || fr.length !== frames.length - 1) return done({});
      const dups = {};
      let rep = frames[0].n;
      let acc = 0;
      for (let i = 1; i < frames.length; i++) {
        acc += fr[i - 1];
        if (fr[i - 1] <= MAX_CHANGED && acc <= MAX_CHANGED) dups[frames[i].n] = rep;
        else { rep = frames[i].n; acc = 0; }
      }
      done(dups);
    });
  });
}
