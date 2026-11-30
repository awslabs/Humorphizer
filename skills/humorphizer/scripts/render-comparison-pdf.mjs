#!/usr/bin/env node
// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// Renders an HTML file to a PDF using Playwright headless.
// Used to turn a critique (or any complete, self-contained HTML document)
// into a PDF. This script does not modify the HTML.
//
// Usage:
//   node render-comparison-pdf.mjs <input.html> <output.pdf>
//
// Exits with code 0 on success. Prints the output path on stdout for the
// caller to capture.

import path from 'node:path';
import fs from 'node:fs';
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

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('usage: render-comparison-pdf.mjs <input.html> <output.pdf>');
  process.exit(2);
}
const [inHtml, outPdf] = args;
if (!fs.existsSync(inHtml)) {
  console.error('input html not found:', inHtml);
  process.exit(1);
}
fs.mkdirSync(path.dirname(outPdf), { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const url = 'file://' + path.resolve(inHtml);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: outPdf,
    format: 'Letter',
    printBackground: true,
    margin: { top: '0.9in', right: '1in', bottom: '0.9in', left: '1in' },
    preferCSSPageSize: true
  });
  console.log(outPdf);
} finally {
  await browser.close();
}
