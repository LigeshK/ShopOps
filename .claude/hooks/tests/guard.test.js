// TESTS for guard.js (M0-S03a)
// Run: node --test ".claude/hooks/tests/*.test.js"
//
// Each test does what Claude Code does: start guard.js, send it a JSON event, then check
//   - the exit code (2 = blocked, 0 = allowed)
//   - the audit log (one line per block, none per allow)
// BLOCK = commands that must be stopped. ALLOW = safe commands that must still work
// (a guard that blocks everything is useless).
// Fake secrets are built from pieces, e.g. 'AKIA' + 'Q'.repeat(16), so this file
// never contains a real-looking key (which would trip secret scanners).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const GUARD = path.join(__dirname, '..', 'guard.js');

// Start guard.js with `stdin` as its input and a fresh temp audit log.
// Returns the exit code, the message it printed, and the audit lines it wrote.
function run(stdin) {
  const log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'shopops-guard-')), 'audit.log');
  const r = spawnSync(process.execPath, [GUARD], {
    input: stdin,
    encoding: 'utf8',
    env: { ...process.env, SHOPOPS_AUDIT_LOG: log },
  });
  const lines = fs.existsSync(log)
    ? fs.readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))
    : [];
  return { code: r.status, stderr: r.stderr, lines };
}

// Build the JSON event Claude Code would send for a shell command.
const event = (command, tool = 'Bash') => JSON.stringify({ tool_name: tool, tool_input: { command } });

// [command, tool] pairs that must be BLOCKED.
const BLOCK = [
  // git writes: direct, chained, wrapped, with global options
  ['git commit --dry-run -m x', 'Bash'],
  ['git push --dry-run', 'PowerShell'],
  ['cd /e/aws_ecom && git commit -m x', 'Bash'],
  ['git -C . commit -m x', 'Bash'],
  ['git --no-pager -c user.name=x push', 'Bash'],
  ['bash -c "git push"', 'Bash'],
  ['bash -lc \'git reset --hard\'', 'Bash'],
  ['sh -c "echo hi; git add ."', 'Bash'],
  ['pwsh -NoProfile -Command "git push"', 'PowerShell'],
  ['powershell -c "git stash"', 'PowerShell'],
  ['cmd /c git checkout main', 'PowerShell'],
  ['echo $(git branch -D x)', 'Bash'],
  ['Invoke-Expression "git rebase main"', 'PowerShell'],
  ['/usr/bin/git push', 'Bash'],
  ['git.exe push', 'PowerShell'],
  ['env GIT_DIR=x git commit', 'Bash'],
  ['wsl git push', 'PowerShell'],
  ['ls | xargs git rm', 'Bash'],
  // terraform
  ['terraform apply -help', 'Bash'],
  ['terraform -chdir=infra destroy', 'Bash'],
  ['terraform state rm x', 'Bash'],
  ['terraform workspace delete dev', 'Bash'],
  ['terraform plan -out p && tofu apply p', 'Bash'],
  ['something --auto-approve', 'Bash'],
  // aws writes and secret reads
  ['aws ec2 terminate-instances --instance-ids i-0 --profile nonexistent', 'Bash'],
  ['aws --profile x s3 rm s3://none', 'Bash'],
  ['aws s3 sync . s3://b', 'PowerShell'],
  ['aws lambda invoke --function-name f out.json', 'Bash'],
  ['aws cloudformation deploy --template-file t.yml', 'Bash'],
  ['aws configure set region x', 'Bash'],
  ['aws secretsmanager get-secret-value --secret-id x', 'Bash'],
  ['aws ssm get-parameter --name x --with-decryption', 'Bash'],
  ['aws ecr get-login-password', 'Bash'],
  ['bash -c "aws iam create-user --user-name x"', 'Bash'],
  // recursive deletes
  ['rm -rf ./_none_', 'Bash'],
  ['rm -fr x', 'Bash'],
  ['rm --recursive x', 'Bash'],
  ['Remove-Item -Recurse -Force x', 'PowerShell'],
  ['rm -r x', 'PowerShell'],
  ['rd /s /q x', 'PowerShell'],
  // secret files read by other commands
  ['cat .env', 'Bash'],
  ['cat ./.env.local', 'Bash'],
  ['Get-Content .env', 'PowerShell'],
  ['type prod.tfvars', 'PowerShell'],
  ['head ~/.aws/credentials', 'Bash'],
  ['grep KEY .env', 'Bash'],
  // cannot be inspected
  ['powershell -EncodedCommand ZQBjAGgAbwA=', 'PowerShell'],
  ['pwsh -enc ZQBjAGgAbwA=', 'PowerShell'],
];

// [command, tool] pairs that must be ALLOWED (read-only or harmless).
const ALLOW = [
  ['git status', 'Bash'],
  ['git -C /e/aws_ecom status --short', 'Bash'],
  ['git log --oneline -5', 'Bash'],
  ['git diff HEAD', 'PowerShell'],
  ['git ls-files', 'Bash'],
  ['aws sts get-caller-identity --profile nonexistent', 'Bash'],
  ['aws ec2 describe-instances', 'Bash'],
  ['aws s3 ls', 'Bash'],
  ['aws ssm get-parameter --name x', 'Bash'],
  ['terraform fmt -check', 'Bash'],
  ['terraform validate', 'Bash'],
  ['terraform plan', 'Bash'],
  ['terraform -chdir=infra plan', 'Bash'],
  ['aws --profile x --region ap-southeast-2 s3 ls', 'Bash'],
  ['node --test .claude/hooks/tests/', 'Bash'],
  ['echo "git push is blocked"', 'Bash'],
  ['Remove-Item -Force x.tmp', 'PowerShell'],
  ['rm x.tmp', 'Bash'],
  ['node -e "console.log(process.env.HOME)"', 'Bash'],
  ['$env:PATH', 'PowerShell'],
  ['cat README.md', 'Bash'],
  ['ls -la ~/.claude/projects/', 'Bash'],
];

// One test per BLOCK command: exit 2, a "blocked" message, exactly one audit line.
for (const [cmd, tool] of BLOCK) {
  test(`blocks [${tool}] ${cmd}`, () => {
    const r = run(event(cmd, tool));
    assert.strictEqual(r.code, 2, `expected block, stderr: ${r.stderr}`);
    assert.match(r.stderr, /\[guard\] blocked:/);
    assert.strictEqual(r.lines.length, 1, 'one audit line per block');
    assert.strictEqual(r.lines[0].decision, 'block');
    assert.strictEqual(r.lines[0].tool, tool);
  });
}

// One test per ALLOW command: exit 0 and nothing logged.
for (const [cmd, tool] of ALLOW) {
  test(`allows [${tool}] ${cmd}`, () => {
    const r = run(event(cmd, tool));
    assert.strictEqual(r.code, 0, `expected allow, stderr: ${r.stderr}`);
    assert.strictEqual(r.lines.length, 0, 'allows are not logged by the guard');
  });
}

// ---- Special cases ----

// The guard only judges shell commands; anything else passes.
test('ignores tools other than Bash and PowerShell', () => {
  const r = run(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'x' } }));
  assert.strictEqual(r.code, 0);
});

// Fail closed: broken input must block, not allow.
test('fails closed on bad JSON', () => {
  const r = run('not json');
  assert.strictEqual(r.code, 2);
  assert.match(r.lines[0].reason, /fail closed/);
});

test('fails closed when command is missing', () => {
  const r = run(JSON.stringify({ tool_name: 'Bash', tool_input: {} }));
  assert.strictEqual(r.code, 2);
  assert.match(r.lines[0].reason, /no command/);
});

// A secret inside a blocked command must not end up in the log file.
test('masks secrets in the audit line', () => {
  const fakeKey = 'AKIA' + 'Q'.repeat(16);
  const r = run(event(`git commit -m ${fakeKey}`));
  assert.strictEqual(r.code, 2);
  assert.ok(!r.lines[0].input.includes(fakeKey), 'key must not reach the log');
  assert.match(r.lines[0].input, /\[MASKED\]/);
});

test('truncates long input in the audit line', () => {
  const r = run(event('git push ' + 'x'.repeat(500)));
  assert.ok(r.lines[0].input.length <= 200);
});
