#!/usr/bin/env node
// SECRET SCAN HOOK (D13, M0-S03b)
// Claude Code runs this before every Write, Edit or NotebookEdit Claude wants to make.
// It checks only the NEW text (Write content, Edit new_string, NotebookEdit new_source).
// If that text looks like a secret, it blocks the call (exit 2) and logs the file and pattern name,
// never the secret itself. No path is exempt: Claude never writes a secret anywhere (R5).
// Fail closed (runGuard): any error blocks the call.
// Not covered: shell commands that write files (e.g. heredocs); gitleaks in CI is the backstop (M1-S03).
'use strict';
const { SECRET_PATTERNS, block, runGuard } = require('./lib');

const HOOK = 'secret-scan';

// The new text this call would write, as a list of strings.
// Example: Edit {"file_path":"a.js","old_string":"x","new_string":"y"} -> ["y"]
function newText(tool, input) {
  input = input || {};
  if (tool === 'Write') return [input.content];
  if (tool === 'Edit') {
    const parts = [input.new_string];
    if (Array.isArray(input.edits)) for (const e of input.edits) parts.push(e && e.new_string);   // multi-edit form
    return parts;
  }
  if (tool === 'NotebookEdit') return [input.new_source];
  return [];
}

// Names of the secret patterns found in the text. [] = clean.
// Uses String.search, not re.test: the patterns carry the g flag, and a reused re.test
// remembers lastIndex between calls and can miss a match.
function findSecrets(texts) {
  const found = new Set();
  for (const t of texts) {
    if (typeof t !== 'string' || t === '') continue;
    for (const { name, re } of SECRET_PATTERNS) if (t.search(re) !== -1) found.add(name);
  }
  return [...found];
}

if (require.main === module) {
  runGuard(HOOK, (event) => {
    const input = event.tool_input || {};
    const file = input.file_path || input.notebook_path || '(unknown file)';
    const found = findSecrets(newText(event.tool_name, input));
    // Log the path and pattern names only, so the secret never reaches the log.
    if (found.length) block(HOOK, event.tool_name, `secret in new text (${found.join(', ')}) (R5)`, file);
    // otherwise runGuard exits 0: allow
  });
}

module.exports = { newText, findSecrets };
