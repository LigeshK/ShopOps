// TESTS for secret-scan.js (M0-S03b)
// Run: node --test ".claude/hooks/tests/*.test.js"
//
// Each test does what Claude Code does: start secret-scan.js, send it a JSON event, then check
// the exit code (2 = blocked, 0 = allowed) and the audit log (one line per block, none per allow).
// Fake secrets are built from pieces, e.g. 'AKIA' + 'Q'.repeat(16), so this file never
// contains a real-looking key (which would trip this hook and other secret scanners).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { findSecrets } = require('../secret-scan');

const SCAN = path.join(__dirname, '..', 'secret-scan.js');

// Start secret-scan.js with `stdin` as its input and a fresh temp audit log.
function run(stdin) {
  const log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shopops-scan-')), 'audit.log');
  const r = spawnSync(process.execPath, [SCAN], {
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, SHOPOPS_AUDIT_LOG: log },
  });
  const lines = fs.existsSync(log)
    ? fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
    : [];
  return { code: r.status, stderr: r.stderr, raw: fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : '', lines };
}

// Events Claude Code would send for each tool.
const write = (content) => JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'x.txt', content } });
const edit = (new_string) => JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: 'x.txt', old_string: 'a', new_string } });
const nb = (new_source) => JSON.stringify({ tool_name: 'NotebookEdit', tool_input: { notebook_path: 'n.ipynb', new_source } });

// One fake secret per pattern in lib.js SECRET_PATTERNS.
const FAKES = {
  'aws-access-key-id': 'AKIA' + 'Q'.repeat(16),
  'aws-secret-assignment': 'aws_secret_' + 'access_key = ' + 'z'.repeat(40),
  'private-key': '-----BEGIN RSA ' + 'PRIVATE KEY-----',
  'github-token': 'ghp' + '_' + 'a'.repeat(36),
  'slack-token': 'xox' + 'b-' + '1'.repeat(12),
};

// Every pattern must be blocked in every tool, with one audit line that names the pattern
// and does not contain the secret.
for (const [name, secret] of Object.entries(FAKES)) {
  for (const [tool, make] of [['Write', write], ['Edit', edit], ['NotebookEdit', nb]]) {
    test(`blocks ${name} in ${tool}`, () => {
      const r = run(make(`const x = "${secret}";\n`));
      assert.strictEqual(r.code, 2, `expected block, stderr: ${r.stderr}`);
      assert.match(r.stderr, /\[secret-scan\] blocked:/);
      assert.strictEqual(r.lines.length, 1, 'one audit line per block');
      assert.strictEqual(r.lines[0].decision, 'block');
      assert.strictEqual(r.lines[0].tool, tool);
      assert.match(r.lines[0].reason, new RegExp(name));
      assert.ok(!r.raw.includes(secret), 'secret must not reach the audit log');
      assert.ok(!r.stderr.includes(secret), 'secret must not be echoed to Claude');
    });
  }
}

// The multi-edit form: a secret in any of the edits blocks.
test('blocks a secret in the edits[] form', () => {
  const r = run(JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: 'x', edits: [{ new_string: 'ok' }, { new_string: FAKES['github-token'] }] } }));
  assert.strictEqual(r.code, 2);
});

// Two secrets of the same kind, and two kinds, in one text: both found.
test('finds two secrets in one text and names each kind', () => {
  const two = `${FAKES['aws-access-key-id']}\n${FAKES['aws-access-key-id']}\n${FAKES['slack-token']}`;
  const r = run(write(two));
  assert.strictEqual(r.code, 2);
  assert.match(r.lines[0].reason, /aws-access-key-id, slack-token/);
});

// The g-flag trap: scanning twice in one process must give the same answer both times.
test('repeat scans in one process do not miss (no lastIndex carry-over)', () => {
  for (let i = 0; i < 3; i++) assert.deepStrictEqual(findSecrets([FAKES['aws-access-key-id']]), ['aws-access-key-id']);
});

// Clean text and harmless look-alikes must pass, with nothing logged.
const CLEAN = [
  'const region = "ap-southeast-2";\n',
  'AKIA is the prefix of an AWS access key id.',   // prefix alone is not a key
  'aws_secret_access_key is read from the environment, never written here.',   // name without a value
  '-----BEGIN PUBLIC KEY-----',
  'ghp_short',
];
for (const text of CLEAN) {
  test(`allows clean text: ${text.slice(0, 40).trim()}`, () => {
    const r = run(write(text));
    assert.strictEqual(r.code, 0, `expected allow, stderr: ${r.stderr}`);
    assert.strictEqual(r.lines.length, 0);
  });
}

test('allows an empty or missing content field', () => {
  assert.strictEqual(run(write('')).code, 0);
  assert.strictEqual(run(JSON.stringify({ tool_name: 'Write', tool_input: { file_path: 'x' } })).code, 0);
  assert.strictEqual(run(JSON.stringify({ tool_name: 'NotebookEdit', tool_input: { notebook_path: 'n', edit_mode: 'delete' } })).code, 0);
});

test('ignores other tools', () => {
  assert.strictEqual(run(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: FAKES['aws-access-key-id'] } })).code, 0);
});

// Fail closed: broken input must block, not allow.
test('fails closed on bad JSON', () => {
  const r = run('not json');
  assert.strictEqual(r.code, 2);
  assert.match(r.lines[0].reason, /fail closed/);
});
