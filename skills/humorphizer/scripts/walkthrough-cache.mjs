// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// walkthrough-cache.mjs
// -----------------------------------------------------------------------------
// Content-addressed cache for video-mode walkthrough prep.
//
// Key = sha256(video bytes) + skill version + PIPELINE_CACHE_VERSION. A second
// walkthrough of the SAME video bytes on the SAME skill version restores the
// sampled frames, OCR/motion analysis, transcript and context files instead of
// recomputing them. Anything else (different bytes, a new skill release, a
// pipeline change) misses and runs the full pipeline. The critique itself is
// never cached: it always runs fresh over the restored evidence.
//
// Location: $HUMORPHIZER_CACHE_DIR or ~/.cache/humorphizer/walkthrough-cache/
// Opt out:  --no-cache, or HUMORPHIZER_CACHE=0
// Entries are only written when every stage produced its full output, so a run
// that skipped OCR (missing Tesseract) or the transcript (missing Whisper) is
// never replayed into a later, better-equipped run.
// -----------------------------------------------------------------------------

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

// Bump whenever frame sampling, OCR, dedupe, transcript or context/evidence
// output changes shape, so stale entries can never be restored.
export const PIPELINE_CACHE_VERSION = 'p5';
const MAX_ENTRIES = 12;

export function cacheEnabled(cliOpts = {}) {
  return !cliOpts.noCache && process.env.HUMORPHIZER_CACHE !== '0';
}

function cacheRoot() {
  return process.env.HUMORPHIZER_CACHE_DIR
    || path.join(os.homedir(), '.cache', 'humorphizer', 'walkthrough-cache');
}

export function sha256File(p) {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    fs.createReadStream(p).on('data', d => h.update(d)).on('end', () => resolve(h.digest('hex'))).on('error', reject);
  });
}

export function cacheKey(videoSha, skillVersion) {
  return crypto.createHash('sha256')
    .update(`${videoSha}|${skillVersion}|${PIPELINE_CACHE_VERSION}`)
    .digest('hex').slice(0, 32);
}

// What gets cached, relative to the artifact dir. input.webm (the VP9 proxy)
// and the WAV are excluded: neither is read by critique, and the WAV is
// re-extracted in ~1s on a hit.
const CACHED_PATHS = [
  'screenshots',
  'screenshots.json',
  'trace.json',
  'audio/transcript.json',
  'analysis/frames.jsonl',
  'analysis/scenes.json',
  'analysis/context.md',
  'analysis/frames.html',
  'analysis/frame-dups.json',
  'analysis/vision-plan.json',
  'analysis/visual-notes.md'
];

function copyRecursive(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const f of fs.readdirSync(src)) copyRecursive(path.join(src, f), path.join(dst, f));
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

// Returns the stored meta object on a hit (and restores files into
// artifactDir), or null on a miss / any error.
export function restoreFromCache(key, artifactDir) {
  try {
    const dir = path.join(cacheRoot(), key);
    const metaPath = path.join(dir, 'meta.json');
    if (!fs.existsSync(metaPath)) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta.pipeline_cache_version !== PIPELINE_CACHE_VERSION) return null;
    for (const rel of meta.files || []) {
      const src = path.join(dir, 'files', rel);
      if (!fs.existsSync(src)) return null; // incomplete entry: treat as miss
    }
    for (const rel of meta.files || []) copyRecursive(path.join(dir, 'files', rel), path.join(artifactDir, rel));
    const now = new Date();
    try { fs.utimesSync(metaPath, now, now); } catch (_) {}
    return meta;
  } catch (_) {
    return null;
  }
}

export function writeToCache(key, artifactDir, meta) {
  try {
    const root = cacheRoot();
    const dir = path.join(root, key);
    const tmp = `${dir}.tmp-${process.pid}`;
    fs.rmSync(tmp, { recursive: true, force: true });
    const files = CACHED_PATHS.filter(rel => fs.existsSync(path.join(artifactDir, rel)));
    for (const rel of files) copyRecursive(path.join(artifactDir, rel), path.join(tmp, 'files', rel));
    fs.writeFileSync(path.join(tmp, 'meta.json'), JSON.stringify({
      ...meta,
      pipeline_cache_version: PIPELINE_CACHE_VERSION,
      files,
      written_at: new Date().toISOString()
    }, null, 2));
    fs.rmSync(dir, { recursive: true, force: true });
    fs.renameSync(tmp, dir);
    prune(root);
    return true;
  } catch (_) {
    return false;
  }
}

function prune(root) {
  try {
    const entries = fs.readdirSync(root)
      .map(name => {
        const m = path.join(root, name, 'meta.json');
        return fs.existsSync(m) ? { name, mtime: fs.statSync(m).mtimeMs } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.mtime - a.mtime);
    for (const e of entries.slice(MAX_ENTRIES)) {
      fs.rmSync(path.join(root, e.name), { recursive: true, force: true });
    }
  } catch (_) {}
}
