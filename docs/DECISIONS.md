# DECISIONS
Log of decisions. Full ADR text (PLAYBOOK §Templates) is added here when a story makes the decision. IDs shortened from D-A<n> on 9 Dec.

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
| D11 | Claude Code (VS Code) assists the build; claude.ai "ShopOps Review" project reviews; CLAUDE.md is the single rules file | Proposed — M0-S01 |
| D12 | Repo is the system of record; PROGRESS + step notes are the memory | Proposed — M0-S01 |
| D13 | Claude Code hooks in Node; start with 3, add more per milestone | Proposed — M0-S03 |
| D14 | Frontend: Vite + React + TypeScript (Create React App is deprecated) | Proposed — M3 |
| D15 | Terraform state: S3 backend with native lock file, one state per env × stack | Proposed — M2 |
| D16 | Python 3.12 + FastAPI, pytest, ruff, Alembic migrations | Proposed — M3 |
| D17 | Ligesh builds the tasks and owns Git; Claude never runs git write commands, assists on request and gap-checks | Accepted 9 Dec |
