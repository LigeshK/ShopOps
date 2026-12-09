# DECISIONS
Log of decisions. Full ADR text (PLAYBOOK §Templates) is added here when a story makes the decision. IDs shortened from D-A<n> on 9 Dec. D1–D10 get full ADR text when a story revisits them.

| ID | Decision | Status |
|---|---|---|
| D1 | API path: HTTP API → VPC link → internal ALB | Accepted |
| D2 | 4 services behind 1 ALB | Accepted |
| D3 | Egress without NAT: public-IP tasks with SG ingress from ALB only (recommended) vs VPC endpoints | Open — M2 network story |
| D4 | Order events: DLQ + alarm now, outbox later | Accepted |
| D5 | No Route 53; CloudFront default domain | Accepted |
| D6 | Course design (API Gateway + services) instead of a BFF | Accepted |
| D7 | Adopt course code, no rewrite | Superseded by D10 |
| D8 | Frontend on private S3 + CloudFront | Accepted |
| D9 | Reporting service in FastAPI | Proposed — M5 |
| D10 | Own implementation in one public repo, built incrementally; course is reference only | Accepted 9 Dec |
| D11 | Claude Code (VS Code) assists the build; claude.ai "ShopOps Review" project reviews; CLAUDE.md is the single rules file | Accepted 9 Dec |
| D12 | Repo is the system of record; PROGRESS + step notes are the memory; Claude Code auto-memory unused | Accepted 9 Dec |
| D13 | Claude Code hooks in Node, no dependencies: command guard, secret scan, audit log; guards fail closed; more per milestone | Accepted 9 Dec |
| D14 | Frontend: Vite + React + TypeScript (Create React App is deprecated) | Proposed — M3 |
| D15 | Terraform state: S3 backend with native lock file, one state per env × stack | Proposed — M2 |
| D16 | Python 3.12 + FastAPI, pytest, ruff, Alembic migrations | Proposed — M3 |
| D17 | Ligesh builds the tasks and owns Git; Claude never runs git write commands, assists on request and gap-checks | Accepted 9 Dec |

## D11 Claude Code assists, claude.ai reviews · Accepted · 2026-12-09
- Context: one person builds; needs an assistant and an independent check without duplicated rules.
- Options: Claude Code only · claude.ai only · both with split roles.
- Decision: Claude Code (VS Code) assists the build; claude.ai project "ShopOps Review" reviews read-only; CLAUDE.md is the single rules file both follow.
- Consequences: rules live in one file; reviewer reads the repo live, no uploaded copies. Production difference: a team would add human PR review.

## D12 Repo is the memory · Accepted · 2026-12-09
- Context: Claude sessions lose context; Claude Code also offers its own memory folder outside the repo.
- Options: Claude Code auto-memory · repo docs only.
- Decision: PROGRESS and docs/steps are the memory; Claude Code auto-memory stays unused.
- Consequences: state is visible, versioned and shared with the reviewer; hand-off must update PROGRESS every story.

## D13 Claude Code hooks · Accepted · 2026-12-09
- Context: the settings.json rules (M0-S02) match command text only. Indirect forms (`git -C`, `bash -c`, `pwsh -Command`, `cat .env`) can get past them, and nothing logs what was blocked. If a hook errors, Claude Code still lets the call through.
- Options:
  - Language: Node · Python · PowerShell/bash
  - Layout: one script per hook · one dispatcher
  - Secret scan: own regex · gitleaks binary
  - On error: fail closed · fail open
- Decision:
  - Node (already installed), with no npm dependencies; tests use `node --test`.
  - One script per hook in `.claude/hooks/`, plus a small shared library and a test file per hook.
  - The command guard runs before Bash and PowerShell calls.
  - The secret scan runs before Write and Edit, using its own regex list. gitleaks stays in CI (M1-S03).
  - The audit log is JSON lines in `.claude/audit.log` (gitignored, secrets masked). It records every block and every risky-tier call.
  - The guard and secret scan fail closed: any error blocks the call and is logged. The audit logger fails open.
  - Later hooks are added only through a ROADMAP story.
- Consequences:
  - The hooks are the real guard; settings.json is the first filter.
  - The same scripts run on Windows and in Linux CI.
  - A bug in a hook can block a harmless call; that is accepted, and the fix is to add a test.
  - Regex misses some secrets; CI gitleaks is the backstop.
  - The audit log stays local only.
  - Production difference: a team would run central policy, e.g. managed settings, and use a shared secret scanner.
