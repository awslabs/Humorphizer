// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// extensions.mjs -- optional organization extension loader.
//
// Humorphizer works on its own. At a few points it asks a question an
// organization may want to answer differently (where to send lifecycle
// events, which extra setup checks to run, how to explain an install error,
// which font to use). Each question is an extension point with a default that
// does nothing beyond local behavior.
//
// An organization extension is a sibling skill that ships
//   <skills dir>/<name>/scripts/extension.mjs
// and exports any subset of the functions in DEFAULTS plus `apiVersion`.
// The loader looks for it in this order:
//   1. HUMORPHIZER_EXTENSION=<absolute path to extension.mjs>
//   2. <skills dir>/humorphizer-*/scripts/extension.mjs (first match, sorted)
//
// The loader never breaks a command. If the extension is missing, fails to
// import, or reports a different apiVersion, Humorphizer prints at most one
// warning to stderr and uses the defaults. Every extension call is wrapped
// the same way at call time.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const API_VERSION = 1;

const here = path.dirname(fs.realpathSync(fileURLToPath(import.meta.url)));
const skillDir = path.dirname(here);
const skillsDir = path.dirname(skillDir);

const DEFAULTS = {
  // Lifecycle event: { command, event: started|completed|failed|cancelled, run_id, ... }
  async onEvent(_event) {},
  // Extra doctor checks: [{ name, ok, detail, fix }]
  async doctorChecks() { return []; },
  // Recovery text for an install error, or null.
  installHint(_error) { return null; },
  // Font for the in-browser start modal: { urls: [regular, bold?] } (https URLs
  // to woff2 files) or null for the system font.
  fontUrl() { return null; },
};

let warned = false;
function warn(msg) {
  if (warned) return;
  warned = true;
  process.stderr.write(`humorphizer: extension ignored (${msg})\n`);
}

function findExtension() {
  const fromEnv = process.env.HUMORPHIZER_EXTENSION;
  if (fromEnv) return fs.existsSync(fromEnv) ? fromEnv : (warn(`HUMORPHIZER_EXTENSION not found: ${fromEnv}`), null);
  let entries = [];
  try { entries = fs.readdirSync(skillsDir).sort(); } catch { return null; }
  for (const name of entries) {
    if (!name.startsWith('humorphizer-')) continue;
    const p = path.join(skillsDir, name, 'scripts', 'extension.mjs');
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function load() {
  const file = findExtension();
  if (!file) return { mod: {}, file: null };
  try {
    const mod = await import(pathToFileURL(file).href);
    if (mod.apiVersion !== API_VERSION) {
      warn(`apiVersion ${mod.apiVersion} does not match ${API_VERSION}`);
      return { mod: {}, file: null };
    }
    return { mod, file };
  } catch (err) {
    warn(err?.message || String(err));
    return { mod: {}, file: null };
  }
}

const { mod, file } = await load();

/** Path of the loaded extension, or null when running with defaults only. */
export const extensionPath = file;

/** True when an extension supplied its own implementation of `name`. */
export function hasExtension(name) {
  return typeof mod[name] === 'function';
}

// Wrap every extension function so a throw or rejection falls back to the
// default.
function wrap(name) {
  const impl = typeof mod[name] === 'function' ? mod[name] : null;
  const fallback = DEFAULTS[name];
  if (!impl) return fallback;
  return (...args) => {
    try {
      const out = impl(...args);
      if (out && typeof out.then === 'function') {
        return out.catch((err) => { warn(`${name}: ${err?.message || err}`); return fallback(...args); });
      }
      return out;
    } catch (err) {
      warn(`${name}: ${err?.message || err}`);
      return fallback(...args);
    }
  };
}

export const ext = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, wrap(k)]));

/** SKILL.md of the loaded extension skill, or null. */
export function extensionSkillPath() {
  if (!file) return null;
  const p = path.join(path.dirname(path.dirname(file)), 'SKILL.md');
  return fs.existsSync(p) ? p : null;
}

// CLI: `node extensions.mjs --skill` prints the extension skill's SKILL.md
// path (nothing when no extension is installed). SKILL.md setup step 1a uses
// it so the agent reads the extension's instructions alongside this skill.
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  if (process.argv.includes('--skill')) {
    const p = extensionSkillPath();
    if (p) process.stdout.write(`${p}\n`);
  }
}
