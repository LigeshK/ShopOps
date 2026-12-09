#!/usr/bin/env node
// GUARD HOOK (D13, M0-S03a)
// Claude Code runs this before every Bash or PowerShell command Claude wants to run.
// It reads the command, and if it is risky it blocks it (exit 2) and logs why.
// It catches tricks the settings.json text rules miss, e.g. `bash -c "git push"` or `git -C . push`.
// When unsure it blocks: a wrong block is annoying, a wrong allow is dangerous.
'use strict';
const path = require('path');
const { block, runGuard } = require('./lib');

const HOOK = 'guard';

// ---- What counts as risky ----

// Git commands that change the repo. Git is Ligesh's (D17).
const GIT_WRITE = new Set([
  'add', 'commit', 'push', 'pull', 'merge', 'rebase', 'reset', 'checkout', 'switch', 'branch', 'tag',
  'restore', 'clean', 'stash', 'cherry-pick', 'revert', 'rm', 'mv', 'init', 'remote', 'config',
]);
// Git options that take a value, e.g. `git -C . push`: skip "-C" AND "." to find "push".
const GIT_OPTS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);

// Terraform commands that change real infrastructure or state. Only pipelines may do these (R3).
const TF_WRITE = new Set(['apply', 'destroy', 'import', 'state', 'taint', 'untaint', 'force-unlock']);

// AWS operations that change something, e.g. "delete-bucket", "terminate-instances", "invoke".
const AWS_WRITE_VERB = /^(create|delete|put|update|modify|terminate|run|start|stop|attach|detach|associate|disassociate|authorize|revoke|register|deregister|tag|untag|send)-|^(invoke|publish)/;
// AWS options that take a value, e.g. `--profile dev`: skip both words.
const AWS_OPTS_WITH_VALUE = new Set(['--profile', '--region', '--output', '--endpoint-url', '--query', '--color', '--ca-bundle', '--cli-read-timeout', '--cli-connect-timeout']);
// `aws s3` commands that delete, copy or overwrite files.
const AWS_S3_WRITE = new Set(['rm', 'rb', 'cp', 'mv', 'sync']);

// Commands that can print or copy a file's contents...
const READERS = /\b(cat|type|gc|get-content|head|tail|less|more|bat|nl|strings|xxd|od|sed|awk|grep|rg|findstr|select-string|cp|copy|copy-item|base64|certutil|import-csv|source)\b/i;
// ...and files that hold secrets: .env, .env.local, *.tfvars, ~/.aws/
const SENSITIVE_PATH = /(^|[\s'"\\/=:(,])\.env(\.[\w.-]+)?(?![\w])|\.tfvars\b|(^|[\s'"\\/~])\.aws([\\/]|\b)/i;

// ---- Step 1: unwrap ----
// Replace "run this other command" wrappers with ";" so the inner command stands alone.
// Example: bash -c "git push"   becomes   ;  git push
function unwrap(cmd) {
  return cmd
    .replace(/`\r?\n/g, ' ')                                                         // join PowerShell multi-line commands
    .replace(/\b(bash|sh|zsh|dash)(\.exe)?((\s+-[\w-]+)*?)\s+-\w*c\w*\b/gi, ' ; ')  // bash -c / -lc
    .replace(/\b(pwsh|powershell)(\.exe)?\b[^;|&\n]*?\s-c\w*\b/gi, ' ; ')           // pwsh -Command
    .replace(/\bcmd(\.exe)?\s+\/[ck]\b/gi, ' ; ')                                   // cmd /c
    .replace(/\b(invoke-expression|iex)\b/gi, ' ; ')                                 // PowerShell "run this text"
    .replace(/\$\(|[`()]/g, ' ; ')                                                  // $(...), `...`, (...)
    .replace(/['"]/g, ' ');                                                          // drop quotes
}

// ---- Step 2: split ----
// Split chained commands into parts, so each part is checked on its own.
// Example: cd x && git push   becomes   ["cd x", "git push"]
function segments(cmd) {
  return unwrap(cmd).split(/\r?\n|;|&&|\|\||\||&/).map((s) => s.trim()).filter(Boolean);
}

// ---- Step 3: find the real program ----
// Split a part into words and drop leading words that just run the next word.
// Example: sudo env X=1 /usr/bin/git.exe push   becomes   ["git", "push"]
function tokens(seg) {
  const t = seg.split(/\s+/);
  const prefix = /^(sudo|env|command|exec|nohup|time|xargs|call|start|wsl|bash|sh|zsh|dash|pwsh|powershell|cmd)(\.exe)?$/i;
  while (t.length && (prefix.test(t[0]) || /^\w+=/.test(t[0]) || t[0] === '.' || /^-/.test(t[0]) || /^\/[a-z]$/i.test(t[0]))) t.shift();
  // "/usr/bin/git.exe" or "C:\...\git.exe" -> "git"
  if (t.length) t[0] = path.basename(t[0].replace(/\\/g, '/')).replace(/\.exe$/i, '').toLowerCase();
  return t;
}

// Find git's subcommand by skipping options. Example: git --no-pager -C . push -> "push"
function gitSubcommand(t) {
  let i = 1;
  while (i < t.length && t[i].startsWith('-')) {
    i += GIT_OPTS_WITH_VALUE.has(t[i]) ? 2 : 1;
  }
  return (t[i] || '').toLowerCase();
}

// ---- Step 4: judge one part ----
// Returns why the part is risky, or null if it is fine.
function checkSegment(seg) {
  const t = tokens(seg);
  const head = t[0] || '';                              // the program, e.g. "git"
  const rest = t.slice(1).map((x) => x.toLowerCase());  // its arguments

  if (head === 'git') {
    const sub = gitSubcommand(t);
    if (GIT_WRITE.has(sub)) return `git ${sub} (git is Ligesh's, D17)`;
  }

  if (head === 'terraform' || head === 'tofu') {
    const words = rest.filter((x) => !x.startsWith('-'));  // ignore options like -chdir=infra
    if (TF_WRITE.has(words[0])) return `terraform ${words[0]} (R3: pipelines only)`;
    if (words[0] === 'workspace' && words[1] === 'delete') return 'terraform workspace delete (R3)';
  }

  if (head === 'aws') {
    // Keep only the plain words: aws --profile x ec2 terminate-instances -> ["ec2", "terminate-instances", ...]
    const words = [];
    for (let i = 0; i < rest.length; i++) {
      if (AWS_OPTS_WITH_VALUE.has(rest[i])) i++;
      else if (!rest[i].startsWith('-')) words.push(rest[i]);
    }
    if (words[0] === 's3' && AWS_S3_WRITE.has(words[1])) return `aws s3 ${words[1]} (R3)`;
    if (words[0] === 'cloudformation' && words[1] === 'deploy') return 'aws cloudformation deploy (R3)';
    if (words[0] === 'configure') return 'aws configure (credentials)';
    // Commands that print secrets (R5). Checked before the general "write" check.
    if (words[0] === 'secretsmanager' && words[1] === 'get-secret-value') return 'secret read (R5)';
    if (words[0] === 'ecr' && words[1] === 'get-login-password') return 'secret read (R5)';
    if (words[0] === 'ssm' && /^get-parameter/.test(words[1] || '') && rest.includes('--with-decryption')) return 'secret read (R5)';
    const verb = words.find((w) => AWS_WRITE_VERB.test(w));
    if (verb) return `aws write call "${verb}" (R3)`;
  }

  // Deleting a whole folder: rm -rf, Remove-Item -Recurse, rd /s.
  // Plain "rm file" or "Remove-Item -Force file" is allowed.
  const recursiveRm = ['rm', 'remove-item', 'del', 'erase', 'ri', 'rd', 'rmdir'].includes(head)
    && rest.some((x) => /^--recursive$/i.test(x)                // rm --recursive
      || (/^-[a-z]*r[a-z]*$/i.test(x) && x.length <= 4)          // rm -r, -rf, -fr (short, so not -Force)
      || /^-rec(u(r(s(e)?)?)?)?$/i.test(x)                       // -Recurse, or a short form like -rec
      || /^\/s$/i.test(x));                                      // rd /s
  if (recursiveRm) return `recursive delete (${head})`;

  return null;
}

// ---- Main check ----
// Returns why the whole command is risky, or null if it is fine.
function check(command) {
  // These three are checked on the whole text, before splitting.
  if (/\s--?auto-approve\b/i.test(command)) return '-auto-approve (R3)';
  if (/\b(pwsh|powershell)(\.exe)?\b.*\s-e(c|nc\w*)?\b/i.test(command)) return 'encoded PowerShell command cannot be inspected';
  if (READERS.test(command) && SENSITIVE_PATH.test(command)) return 'reads a secrets file (.env, *.tfvars, ~/.aws) (R5)';

  // Then each part on its own.
  for (const seg of segments(command)) {
    const reason = checkSegment(seg);
    if (reason) return reason;
  }
  return null;
}

// ---- Entry point ----
// Runs only when Claude Code starts this file (not when the tests import it).
// runGuard reads the event Claude Code sends, and blocks if anything here throws (fail closed).
if (require.main === module) {
  runGuard(HOOK, (event) => {
    const tool = event.tool_name;
    if (tool !== 'Bash' && tool !== 'PowerShell') return;   // not ours: allow
    const command = event.tool_input && event.tool_input.command;
    if (typeof command !== 'string') throw new Error('no command in tool_input');
    const reason = check(command);
    if (reason) block(HOOK, tool, reason, command);         // risky: log + exit 2
    // otherwise runGuard exits 0: allow
  });
}

module.exports = { check };
