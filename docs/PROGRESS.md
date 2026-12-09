# PROGRESS
Updated: 2026-12-09 · AWS live: none · Spend: AUD 0.00 / 10
Milestone: M0 Claude setup

NEXT: M0-S03 Node.js hooks (secret scan, risky-command guard, audit log) · To Do (decide D13 first; plan needs T1 approval)

Done
- 9 Dec: pack restructured for own, incremental build (D10); course copies removed; ROADMAP replaced with Ligesh's version; Git ownership set (D17).
- 9 Dec: M0-S01 Done (3ca4b75): gap check; docs aligned; D11, D12 accepted; story status tracked in ROADMAP; course name stays public, local path removed; M1-S02 keeps "PR required" with 0 required approvals.
- 9 Dec: M0-S02 Done (commit pending): `.claude/settings.json` (deny/ask/allow, auto-memory off); fresh-session test 11/11 pass (docs/steps/M0-S02.md). Owed: re-check memory folder at session end; untested bypasses (`git -C`, `bash -c`, `cat .env`) go to M0-S03.
- 9 Dec (early, M1-S01 part): Git initialised; public repo `LigeshK/ShopOps` created and pushed (commit d5c3071). Owed: gitleaks scan of full history, version pinning, GitHub CLI.

Open decisions: D3 egress (M2) · D13 hooks (M0-S03) · D14 frontend stack (M3) · D15 Terraform state (M2) · D16 Python toolchain (M3)
Risks: course code committed by mistake (R1, `_reference/` gitignored) · repo public before M1-S02: main unprotected, no push protection, history not yet scanned (accepted by Ligesh 9 Dec) · everything committed is published, history included
Questions for Ligesh: none
Reviewer project: not set up yet (M0-S04)
Blockers: none
