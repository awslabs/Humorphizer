// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// lifecycle.mjs -- command start / end events for script entry points.
//
// Scripts call instrument('<command>') once. That sends a `started` event and
// guarantees exactly one end event (completed, failed, or cancelled) on every
// exit path, through the onEvent extension point. Without an organization
// extension, onEvent does nothing and instrument() changes no process
// behavior: process.exit is only wrapped when an extension listens.
//
// Events carry no paths, project names, transcript or critique text, code,
// or URLs. Fields: command, event, run_id, outcome, duration_ms, exit_code,
// harness, os, arch, node_version, plus the caller's small `extra` fields.

import { randomUUID } from 'node:crypto';
import { ext, hasExtension } from './extensions.mjs';
import { detectHarness } from './harness.mjs';

function base() {
  return {
    harness: detectHarness(),
    os: process.platform,
    arch: process.arch,
    node_version: process.versions.node,
    session_id: process.env.HUMORPHIZER_SESSION_ID,
  };
}

/** Send one lifecycle event. Never throws. */
export async function emit(fields) {
  if (process.env.HUMORPHIZER_EVENTS === '0') return;
  try {
    const event = { ...base(), ...fields };
    for (const k of Object.keys(event)) if (event[k] === undefined || event[k] === null) delete event[k];
    await ext.onEvent(event);
  } catch {}
}

/**
 *   const run = startRun('walkthrough', { mode: 'video' });
 *   ... await run.end('ok', { frames: 52 });
 */
export function startRun(command, extra = {}) {
  const run_id = randomUUID();
  const t0 = Date.now();
  const started = emit({ command, event: 'started', run_id, ...extra });
  let ended = false;
  const end = async (outcome = 'ok', more = {}) => {
    if (ended) return;
    ended = true;
    const event = outcome === 'ok' ? 'completed' : outcome === 'cancelled' ? 'cancelled' : 'failed';
    await started;
    await emit({ command, event, outcome, run_id, duration_ms: Date.now() - t0, ...extra, ...more });
  };
  return { run_id, end };
}

/**
 * One-line instrumentation for a script entry point. Exit code 0 = ok,
 * 130 = cancelled, anything else = failed. Adds no signal listener, so a
 * script's own Ctrl-C save path is untouched.
 */
export function instrument(command, extra = {}) {
  const run = startRun(command, extra);
  if (!hasExtension('onEvent')) return run;
  const realExit = process.exit.bind(process);
  let exiting = false;
  const finish = (code) => {
    if (exiting) return;
    exiting = true;
    const outcome = code === 0 ? 'ok' : code === 130 ? 'cancelled' : 'error';
    run.end(outcome, code === 0 ? {} : { exit_code: code }).finally(() => realExit(code));
  };
  process.exit = (code) => finish(code ?? process.exitCode ?? 0);
  process.once('beforeExit', () => finish(process.exitCode ?? 0));
  return run;
}
