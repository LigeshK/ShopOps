# PROGRESS
Updated: 2026-12-09 · AWS live: none · Spend: AUD 0.00 / 10
Milestone: M2 Terraform and AWS foundation (M1 signed off by Ligesh 9 Dec, pending M1-S03 green PR checks)

NEXT: M2-S02 bootstrap stack · In Progress (option A approved 9 Dec; files written, fmt + validate pass; Ligesh: add MFA to `bedrockadmin`, then `terraform plan` from `infra/bootstrap` and paste the Plan line; apply needs T2 yes; docs/steps/M2-S02.md). M2 backlog (10 stories, draft order) in ROADMAP.
Open from M1: M1-S02 FAILED, row 5: direct push to main accepted (f4e4944, committer Ligesh, no PR); ruleset fixed by Ligesh 9 Dec (reported), not yet proven: next commit, try a direct push to main first (expect rejection), then branch + PR. M1-S03 In Progress, files written, waiting on first PR run (Ligesh: branch, push, PR, report the 4 checks; docs/steps/M1-S03.md). M1-S04 README moved to after M3.

Done
- 9 Dec: pack restructured for own, incremental build (D10); course copies removed; ROADMAP replaced with Ligesh's version; Git ownership set (D17).
- 9 Dec: M0-S01 Done (3ca4b75): gap check; docs aligned; D11, D12 accepted; story status tracked in ROADMAP; course name stays public, local path removed; M1-S02 keeps "PR required" with 0 required approvals.
- 9 Dec: M0-S02 Done (d558180): `.claude/settings.json` (deny/ask/allow, auto-memory off); fresh-session test 11/11 pass (docs/steps/M0-S02.md). Memory folder re-checked 9 Dec: still empty. Untested bypasses (`git -C`, `bash -c`, `cat .env`) go to M0-S03a (now covered there).
- 9 Dec: M0-S03a Done (3992050): Node.js hooks `guard.js` (blocks risky commands, wrapped forms included) + `audit.js` (logs requests) with shared `lib.js` (D13); self-tests 84/84; fresh-session test 8/9 pass, row 7 partial: the `requested` line was logged, but auto mode skipped the `ask` prompt (docs/steps/M0-S03a.md). Untested bypasses are known limits (steps file); M1-S03 CI runs `node --test ".claude/hooks/tests/*.test.js"`.
- 9 Dec: M0-S03b Done (bffc8cd): `secret-scan.js` blocks secrets in Write/Edit/NotebookEdit new text and logs path + pattern name only; self-tests 110/110; fresh-session test 5/5 pass (auto mode, no effect on exit-2 blocks) (docs/steps/M0-S03b.md). Owed: shell-written files and non-pattern secrets not scanned, gitleaks in M1-S03 is the backstop.
- 9 Dec: M0-S04 Done (commit pending): `ShopOps Review` claude.ai project set up; folder connected as project default; Review M0-S03b = FIX (2 doc lines, fixed in 0cc4c48), re-run = PASS; rows 3–4 partial: NEXT not quoted, file:line refs not pasted into evidence (docs/steps/M0-S04.md). Reviewer told to report "evidence shows", not "passes".
- 9 Dec: M0 closed, signed off by Ligesh.
- 9 Dec: pending tasks trimmed by Ligesh to what the portfolio build needs. Kept: M1-S03 CI (first PR run), README, open decisions D3/D14/D15/D16. Dropped: local gitleaks install and GitHub CLI (CI scans full history), CODEOWNERS + PR template, M1-S02 push test, required status checks, M0-S03a row 7 rerun and untested bypass tests, M0-S04 partial rows, reviewer Instructions re-paste.
- 9 Dec: M1-S01 Done (commit pending), scope cut by Ligesh: versions pinned (PLAYBOOK §Engineering standards); tracked files checked (22, none unwanted); full-history gitleaks scan moved to M1-S03 CI; GitHub CLI dropped.
- 9 Dec: M1-S02 recorded Done, reopened same day (see Open from M1): squash only, `main` ruleset (PR required, 0 approvals, no force push/deletion, no bypass), secret scanning + push protection, Dependabot alerts + security updates; applied by Ligesh in web UI, reported not read back; row 5 push test skipped by Ligesh (docs/steps/M1-S02.md). Committed in f4e4944.
- 9 Dec: M2-S01 Done (f4e4944, accepted by Ligesh): ADRs D3 (public-IP tasks, no NAT) and D15 (S3 state, native lock) in DECISIONS (docs/steps/M2-S01.md); markdownlint not yet run.
- 9 Dec: M0-S05 Done (commit pending): safe dev/check commands allowed, `docker push`/`login` denied, `tfplan` ignored; hook self-tests 110/110 (docs/steps/M0-S05.md).
- 9 Dec (early, M1-S01 part): Git initialised; public repo `LigeshK/ShopOps` created and pushed (commit d5c3071).

Open decisions: D14 frontend stack (M3) · D16 Python toolchain (M3) (D3, D15 accepted 9 Dec)
Risks: course code committed by mistake (R1, `_reference/` gitignored) · public repo history not yet scanned by gitleaks (accepted by Ligesh 9 Dec; first M1-S03 run covers it) · everything committed is published, history included
Questions for Ligesh: none
Reviewer project: `ShopOps Review` set up 9 Dec; E:\aws_ecom connected live as project default folder; Review M0-S03b at 0cc4c48 = PASS
Blockers: none
