// SHARED HELPERS for ShopOps Claude Code hooks (D13). No npm packages needed.
//
// How a hook talks to Claude Code:
//   IN:  Claude Code sends one JSON event on stdin, e.g. {"tool_name":"Bash","tool_input":{"command":"git push"}}
//   OUT: exit 0 = allow · exit 2 = block (the message on stderr is shown to Claude)
//        any other exit = hook error, and Claude Code still runs the tool. That is why runGuard turns errors into exit 2.
'use strict';
const fs = require('fs');
const path = require('path');

// Project folder. Claude Code sets CLAUDE_PROJECT_DIR; otherwise use two folders up from this file.
const PROJECT_DIR = process.env.CLAUDE_PROJECT_DIR || path.resolve(__dirname, '..', '..');
// Keep audit lines short.
const MAX_INPUT = 200;

// What secrets look like. Used here to hide secrets in the audit log; the secret scan (M0-S03b) reuses it.
const SECRET_PATTERNS = [
  { name: 'aws-access-key-id', re: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/g },
  { name: 'aws-secret-assignment', re: /aws_secret_access_key\s*[=:]\s*\S+/gi },
  { name: 'private-key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { name: 'github-token', re: /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})\b/g },
  { name: 'slack-token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g },
];

// Where the audit log goes. Tests set SHOPOPS_AUDIT_LOG to a temp file so the real log stays clean.
function auditPath() {
  return process.env.SHOPOPS_AUDIT_LOG || path.join(PROJECT_DIR, '.claude', 'audit.log');
}

// Replace anything that looks like a secret with [MASKED].
function mask(text) {
  let out = String(text);
  for (const { re } of SECRET_PATTERNS) out = out.replace(re, '[MASKED]');
  return out;
}

// Read the JSON event Claude Code sent. Bad JSON throws, and runGuard turns that into a block.
function readEvent() {
  return JSON.parse(fs.readFileSync(0, 'utf8'));
}

// Add one line to the audit log, e.g.
// {"ts":"2026-12-09T10:00:00Z","hook":"guard","tool":"Bash","decision":"block","reason":"git push ...","input":"git push"}
// If writing fails we carry on (fail open): a broken log must never stop work.
function audit(entry) {
  try {
    const input = mask(entry.input == null ? '' : entry.input).slice(0, MAX_INPUT);
    const line = JSON.stringify({ ts: new Date().toISOString(), ...entry, input });
    fs.appendFileSync(auditPath(), line + '\n');
  } catch (_) { /* ignore: fail open */ }
}

// Stop the tool call: log it, tell Claude why, exit 2.
function block(hook, tool, reason, input) {
  audit({ hook, tool, decision: 'block', reason, input });
  process.stderr.write(`[${hook}] blocked: ${reason}\n`);
  process.exit(2);
}

// Run a guard hook safely (fail closed).
// fn(event) checks the event and calls block() if needed. If it returns, the call is allowed (exit 0).
// If anything goes wrong (bad input, a bug), the call is blocked: a broken lock keeps the door shut.
function runGuard(hook, fn) {
  let event = {};
  try {
    event = readEvent();
    fn(event);
    process.exit(0);
  } catch (err) {
    block(hook, event.tool_name || 'unknown', `hook error (fail closed): ${err.message}`, JSON.stringify(event.tool_input || ''));
  }
}

module.exports = { SECRET_PATTERNS, auditPath, mask, audit, block, runGuard };
