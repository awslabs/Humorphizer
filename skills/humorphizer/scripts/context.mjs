#!/usr/bin/env node
// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
//
// Humorphizer session-context helper.
//
// Reads TEAMMATE.md / PRODUCT.md and detects project signals for the loading
// LLM to consume as session context.
//
// Silent by default.
//   - No flags: emits nothing on stdout. Writes the resolved context to
//     `.humorphizer/context/latest.json` for the LLM to read. Exits 0.
//   - `--verbose`: emit the human-readable summary to stdout.
//   - `--json`: emit machine-readable JSON to stdout (also written to the
//     context file). Useful for hooks or programmatic callers.
//
// The LLM host that invokes this script should NOT display its stdout by
// default; the presence of the file is the signal. This keeps raw script
// output (such as NO_TEAMMATE_MD) out of the chat.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const jsonMode = args.includes('--json');
const targetIndex = args.indexOf('--target');
const targetArg = targetIndex >= 0 ? args[targetIndex + 1] : null;

if (targetIndex >= 0 && !targetArg) {
  process.stderr.write('Usage: context.mjs [--target <path>] [--verbose] [--json]\n');
  process.exit(2);
}

const cwd = process.cwd();
const targetPath = targetArg ? path.resolve(cwd, targetArg) : null;
const targetExists = targetPath ? fs.existsSync(targetPath) : null;
const startPath = targetExists && fs.statSync(targetPath).isFile()
  ? path.dirname(targetPath)
  : targetExists
    ? targetPath
    : cwd;

const projectRoot = findProjectRoot(startPath);
const teammatePath = findContextFile(projectRoot, ['TEAMMATE.md', 'teammate.md']);
const productPath = findContextFile(projectRoot, ['PRODUCT.md', 'product.md']);
const signals = scanSignals(projectRoot);

const teammateText = teammatePath ? fs.readFileSync(teammatePath, 'utf8').trim() : null;
const productText = productPath ? fs.readFileSync(productPath, 'utf8').trim() : null;

const result = {
  targetPath,
  targetExists,
  projectRoot,
  teammatePath: relativeOrNull(projectRoot, teammatePath),
  productPath: relativeOrNull(projectRoot, productPath),
  teammateText,
  productText,
  signals,
  ts: new Date().toISOString()
};

// Always persist the resolved context to a well-known path so the LLM host
// can read it via file, not stdout.
try {
  const ctxDir = path.join(cwd, '.humorphizer', 'context');
  fs.mkdirSync(ctxDir, { recursive: true });
  fs.writeFileSync(path.join(ctxDir, 'latest.json'), JSON.stringify(result, null, 2));
} catch (_) {
  // Non-fatal: continue without persistent state
}

if (jsonMode) {
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  process.exit(0);
}

if (verbose) {
  if (teammatePath) {
    console.log('# TEAMMATE.md\n');
    console.log(teammateText);
  } else {
    console.log('NO_TEAMMATE_MD: No TEAMMATE.md was found for this project.');
  }
  if (productPath) {
    console.log('\n---\n\n# PRODUCT.md\n');
    console.log(productText);
  }
  console.log('\n---\n\nRESOLVED_CONTEXT:');
  console.log(JSON.stringify(result, null, 2));
}

// Silent by default: exit 0 with the context persisted to .humorphizer/context/latest.json
process.exit(0);

function findProjectRoot(start) {
  const home = path.resolve(os.homedir());
  let dir = path.resolve(start);
  let nearestMarker = null;

  while (true) {
    if (hasAny(dir, ['TEAMMATE.md', 'teammate.md', 'PRODUCT.md', 'product.md'])) {
      return dir;
    }
    if (!nearestMarker && hasAny(dir, ['package.json', 'Cargo.toml', 'pyproject.toml', 'pubspec.yaml'])) {
      nearestMarker = dir;
    }
    if (fs.existsSync(path.join(dir, '.git')) && dir !== home) {
      return nearestMarker || dir;
    }
    if (dir === home || path.dirname(dir) === dir) {
      return nearestMarker || path.resolve(start);
    }
    dir = path.dirname(dir);
  }
}

function findContextFile(root, names) {
  const dirs = [
    root,
    path.join(root, 'docs'),
    path.join(root, '.agents', 'context'),
  ];
  for (const dir of dirs) {
    for (const name of names) {
      const candidate = path.join(dir, name);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
  }
  return null;
}

function scanSignals(root) {
  const entries = safeReadDir(root);
  const names = new Set(entries.map((entry) => entry.name));
  const packageJson = readJson(path.join(root, 'package.json'));
  const deps = {
    ...(packageJson?.dependencies || {}),
    ...(packageJson?.devDependencies || {}),
  };
  return {
    hasCode: [
      'src', 'app', 'pages', 'components', 'public', 'ios', 'android',
      'package.json', 'Cargo.toml', 'pyproject.toml', 'pubspec.yaml',
    ].some((name) => names.has(name)),
    hasPromptsOrAgents: [
      'agents', 'skills', 'prompts', 'context', '.claude', '.kiro', '.codex',
    ].some((name) => names.has(name)),
    frameworks: detectFrameworks(deps, names),
    likelyTargets: [
      'src', 'app', 'pages', 'components', 'agents', 'skills', 'prompts',
    ].filter((name) => names.has(name)),
  };
}

function detectFrameworks(deps, names) {
  const found = [];
  const checks = [
    ['next', 'Next.js'],
    ['react', 'React'],
    ['vue', 'Vue'],
    ['svelte', 'Svelte'],
    ['@angular/core', 'Angular'],
    ['expo', 'Expo'],
    ['react-native', 'React Native'],
  ];
  for (const [key, label] of checks) {
    if (deps[key]) found.push(label);
  }
  if (names.has('pubspec.yaml')) found.push('Flutter');
  if (names.has('Cargo.toml')) found.push('Rust');
  if (names.has('pyproject.toml')) found.push('Python');
  return [...new Set(found)];
}

function hasAny(dir, names) {
  return names.some((name) => fs.existsSync(path.join(dir, name)));
}

function safeReadDir(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function relativeOrNull(root, file) {
  return file ? path.relative(root, file).split(path.sep).join('/') : null;
}
