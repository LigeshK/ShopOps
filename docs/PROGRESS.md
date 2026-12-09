# PROGRESS
Updated: 2026-12-09 · AWS live: none · Spend: AUD 0.00 / 10
Milestone: M0 Claude setup

NEXT: M0-S04 optional claude.ai reviewer project · In Progress (option A approved 9 Dec; waiting on Ligesh's claude.ai setup + test, docs/steps/M0-S04.md)

Done
- 9 Dec: pack restructured for own, incremental build (D10); course copies removed; ROADMAP replaced with Ligesh's version; Git ownership set (D17).
- 9 Dec: M0-S01 Done (3ca4b75): gap check; docs aligned; D11, D12 accepted; story status tracked in ROADMAP; course name stays public, local path removed; M1-S02 keeps "PR required" with 0 required approvals.
- 9 Dec: M0-S02 Done (d558180): `.claude/settings.json` (deny/ask/allow, auto-memory off); fresh-session test 11/11 pass (docs/steps/M0-S02.md). Memory folder re-checked 9 Dec: still empty. Untested bypasses (`git -C`, `bash -c`, `cat .env`) go to M0-S03a (now covered there).
- 9 Dec: M0-S03a Done (3992050): Node.js hooks `guard.js` (blocks risky commands, wrapped forms included) + `audit.js` (logs requests) with shared `lib.js` (D13); self-tests 84/84; fresh-session test 8/9 pass, row 7 partial: the `requested` line was logged, but auto mode skipped the `ask` prompt (docs/steps/M0-S03a.md). Owed: rerun row 7 in default permission mode; untested bypasses listed in the Debt section of the steps file; M1-S03 CI must run `node --test ".claude/hooks/tests/*.test.js"`.
- 9 Dec: M0-S03b Done (bffc8cd): `secret-scan.js` blocks secrets in Write/Edit/NotebookEdit new text and logs path + pattern name only; self-tests 110/110; fresh-session test 5/5 pass (auto mode, no effect on exit-2 blocks) (docs/steps/M0-S03b.md). Owed: shell-written files and non-pattern secrets not scanned, gitleaks in M1-S03 is the backstop.
- 9 Dec (early, M1-S01 part): Git initialised; public repo `LigeshK/ShopOps` created and pushed (commit d5c3071). Owed: gitleaks scan of full history, version pinning, GitHub CLI.

Open decisions: D3 egress (M2) · D14 frontend stack (M3) · D15 Terraform state (M2) · D16 Python toolchain (M3)
Risks: course code committed by mistake (R1, `_reference/` gitignored) · repo public before M1-S02: main unprotected, no push protection, history not yet scanned (accepted by Ligesh 9 Dec) · everything committed is published, history included
Questions for Ligesh: none
Reviewer project: `ShopOps Review` set up 9 Dec; E:\aws_ecom connected live as default folder; M0-S04 test evidence pending
Blockers: none
