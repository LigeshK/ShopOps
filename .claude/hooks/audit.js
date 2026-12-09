#!/usr/bin/env node
// AUDIT HOOK (D13, M0-S03a)
// Claude Code runs this before Claude uses a "risky-tier" tool: subagents (Agent), Skills,
// web search/fetch, and MCP connectors (mcp__...). R8 says these need a reason and Ligesh's OK.
// It only RECORDS the request in .claude/audit.log. It never blocks.
// It runs before the permission prompt, so "requested" means Claude asked, not that Ligesh approved.
// Fail open: whatever goes wrong, exit 0, because a broken recorder must not stop work.
'use strict';
const fs = require('fs');
const { audit } = require('./lib');

const HOOK = 'audit';

// Pick the one field that says what the call is about, so the log line is short and readable.
// Example: WebSearch {"query":"aws pricing"} -> "aws pricing"
function summarise(tool, input) {
  input = input || {};
  if (tool === 'WebSearch') return input.query;
  if (tool === 'WebFetch') return input.url;
  if (tool === 'Agent') return `${input.subagent_type || 'agent'}: ${input.description || input.prompt || ''}`;
  if (tool === 'Skill') return `${input.skill || ''} ${input.args || ''}`.trim();
  return JSON.stringify(input);   // MCP tools and anything else: the whole input (audit() shortens it)
}

if (require.main === module) {
  try {
    const event = JSON.parse(fs.readFileSync(0, 'utf8'));
    audit({ hook: HOOK, tool: event.tool_name, decision: 'requested', input: summarise(event.tool_name, event.tool_input) });
  } catch (err) {
    // Bad input or a bug: note it if we can, then carry on.
    audit({ hook: HOOK, tool: 'unknown', decision: 'error', reason: err.message, input: '' });
  }
  process.exit(0);   // always allow: the permission prompt (settings.json "ask") still applies
}

module.exports = { summarise };
