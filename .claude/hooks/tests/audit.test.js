// TESTS for audit.js (M0-S03a)
// Run: node --test ".claude/hooks/tests/*.test.js"
//
// Each test starts audit.js like Claude Code would, sends a JSON event, and checks:
//   - it always exits 0 (the audit hook never blocks)
//   - it writes exactly one readable line to a temp audit log
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const AUDIT = path.join(__dirname, '..', 'audit.js');

// Start audit.js with `stdin` as input. `log` lets a test point the log somewhere unusual.
function run(stdin, log) {
  log = log || path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shopops-audit-')), 'audit.log');
  const r = spawnSync(process.execPath, [AUDIT], {
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, SHOPOPS_AUDIT_LOG: log },
  });
  const lines = fs.existsSync(log) && fs.statSync(log).isFile()
    ? fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
    : [];
  return { code: r.status, stderr: r.stderr, lines };
}

const event = (tool_name, tool_input) => JSON.stringify({ tool_name, tool_input });

// [tool, input, text the log line must contain]
const CASES = [
  ['WebSearch', { query: 'fargate pricing sydney' }, 'fargate pricing sydney'],
  ['WebFetch', { url: 'https://example.com/doc', prompt: 'summarise' }, 'https://example.com/doc'],
  ['Agent', { subagent_type: 'Explore', description: 'find hook files', prompt: 'long text' }, 'Explore: find hook files'],
  ['Skill', { skill: 'code-review', args: 'low' }, 'code-review low'],
  ['mcp__claude-artifacts__list_artifacts', { limit: 1 }, '"limit":1'],
];

// One test per tool type: exit 0, one "requested" line that says what was asked.
for (const [tool, input, expected] of CASES) {
  test(`logs ${tool}`, () => {
    const r = run(event(tool, input));
    assert.strictEqual(r.code, 0, 'audit never blocks');
    assert.strictEqual(r.lines.length, 1);
    assert.strictEqual(r.lines[0].hook, 'audit');
    assert.strictEqual(r.lines[0].tool, tool);
    assert.strictEqual(r.lines[0].decision, 'requested');
    assert.ok(r.lines[0].input.includes(expected), `log input was: ${r.lines[0].input}`);
  });
}

// ---- Special cases ----

// A secret in the request must be hidden in the log.
test('masks secrets', () => {
  const fakeToken = 'ghp_' + 'a'.repeat(36);
  const r = run(event('WebFetch', { url: `https://x.test/?t=${fakeToken}` }));
  assert.strictEqual(r.code, 0);
  assert.ok(!r.lines[0].input.includes(fakeToken), 'token must not reach the log');
  assert.match(r.lines[0].input, /\[MASKED\]/);
});

// Long input is cut to 200 characters.
test('truncates long input', () => {
  const r = run(event('WebSearch', { query: 'x'.repeat(500) }));
  assert.ok(r.lines[0].input.length <= 200);
});

// Fail open: bad input is noted as an error, and the call still goes ahead.
test('fails open on bad JSON', () => {
  const r = run('not json');
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.lines[0].decision, 'error');
});

// Fail open: if the log cannot be written (here the "file" is a folder), still exit 0.
test('fails open when the log cannot be written', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shopops-audit-'));
  const r = run(event('WebSearch', { query: 'q' }), dir);
  assert.strictEqual(r.code, 0);
  assert.strictEqual(r.stderr, '');
});
