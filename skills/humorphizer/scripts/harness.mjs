// Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.
// SPDX-License-Identifier: Apache-2.0
// harness.mjs -- which agent harness is driving this script.
//
// Used by vision-pass.mjs to pick the describer CLI, and passed to extension
// events so an organization extension can tell harnesses apart.
// HUMORPHIZER_HARNESS overrides detection.

export function detectHarness() {
  const e = process.env;
  if (e.HUMORPHIZER_HARNESS) return e.HUMORPHIZER_HARNESS;
  if (e.CLAUDECODE || e.CLAUDE_CODE_ENTRYPOINT) return 'claude-code';
  if (e.CODEX_SANDBOX || e.CODEX_HOME || e.CODEX_SANDBOX_NETWORK_DISABLED) return 'codex';
  if (e.KIRO_SESSION_ID || e.KIRO_CHAT_LOG_FILE || e.Q_TERM || e.KIROCREW_HOST_PID) return 'kiro-cli';
  return 'unknown';
}
