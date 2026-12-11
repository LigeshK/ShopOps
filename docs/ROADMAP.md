# ROADMAP
Story flow, Definition of Done → PLAYBOOK · execution rules → CLAUDE.md · design → CONTEXT.

## 1. Delivery principles
- Build incrementally: complete and verify each milestone before starting the next. One milestone and one Jira-style story at a time (IDs `M<n>-S<nn>`); story status is tracked in the Status column below (values per PLAYBOOK), no external tool.
- Write detailed stories for M2–M6 only when that milestone starts; review and approve the milestone backlog before implementation.
- Don't change approved architecture, scope or technology choices without my approval. Don't implement future-milestone scope early.
- Reuse established patterns; avoid unnecessary abstractions and dependencies. Keep docs aligned with the implementation.
- Security, testing, cost and cleanup are part of delivery, not separate activities.
- Explicit approval for Terraform apply/destroy, destructive operations and architectural deviations.

## 2. Milestones
| M | Objective | Exit criteria | AWS target |
|---|---|---|---|
| M0 | Claude Code setup | CLAUDE.md and docs reviewed; settings and hooks implemented and self-tested | $0 |
| M1 | Git and CI baseline | Public `ShopOps` repo; protected main; secret protection; PR checks green | $0 |
| M2 | Terraform and AWS foundation | Remote state + GitHub OIDC; stacks validated; pipeline supports plan, approval, apply, destroy; cleanup verified | ~AUD 1 |
| M3 | Application development and integration | Product, user, cart, order and frontend implemented, tested, containerised, deployed; business flows verified | ~AUD 3 |
| M4 | Production-grade delivery | Immutable image promotion; DB migrations; rollback demonstrated; monitoring and AWS e2e tests operational | ~AUD 2 |
| M5 | Reporting and governed AI | Reports validated; access controls enforced; AI evaluation and security tests pass; app works with AI disabled | ~AUD 2 |
| M6 | Showcase and decommission | Fresh-clone demo works from README; docs complete; billable resources destroyed; spend within AUD 10 | $0 |
AWS targets are indicative. Track actual cost, including resources that charge while idle.

## 3. M0 – Claude Code setup (Done 9 Dec, signed off by Ligesh)
Goal: a secure, consistent, token-efficient Claude Code environment.
| ID | Story | Pts | Acceptance criteria | Status |
|---|---|---|---|---|
| M0-S01 | Review CLAUDE.md, docs map and rules; accept D11, D12 | 1 | Given the docs gap check, when Ligesh reviews the fixes, then D11/D12 are decided, every gap is closed or assigned to a story, and evidence is in docs/steps/M0-S01.md | Done |
| M0-S02 | `.claude/settings.json`: tool allow/deny lists, AWS CLI read-only by default; MCP connectors, subagents and web tools denied unless approved (R8) | 1 | Restricted commands are blocked in a test session | Done |
| M0-S03a | Node.js hooks (D13): risky-command guard (terraform apply/destroy, AWS writes, rm -rf, git write commands, wrapped forms) + audit log | 2 | Given hooks are registered, when a risky command runs directly or wrapped (`git -C`, `bash -c`, `pwsh -Command`, `cat .env`), then it is blocked, logged to `.claude/audit.log`, and block/allow self-tests pass | Done |
| M0-S03b | Node.js hook (D13): secret scan on Write/Edit | 1 | Given the secret scan is registered, when a Write/Edit contains a secret, then it is blocked and logged; clean content passes; self-tests pass | Done |
| M0-S04 | Optional claude.ai reviewer project (docs/CLAUDE_AI_PROJECT.md) | 1 | Given the `ShopOps Review` project is set up from docs/CLAUDE_AI_PROJECT.md with no uploaded docs, when asked "Review M0-S03b", then it reads the live repo and returns PASS/FIX with file:line references | Done |
| M0-S05 | Dev readiness: allow safe dev/check commands, deny `docker push`/`login`, ignore `tfplan` (added 9 Dec, after M0 sign-off) | 1 | Given the settings change, when hook self-tests run, then all pass and allowed commands need no prompt | Done |
Done when: Claude understands the repo, follows the rules and works within the safety controls. Conventions and ADR guidance live in existing docs (PLAYBOOK, DECISIONS); add documents only with a clear purpose.

## 4. M1 – Git and CI baseline (signed off by Ligesh 9 Dec; closes when M1-S03 PR checks are green)
Goal: repository governance and automated validation before application development.
| ID | Story | Pts | Acceptance criteria | Status |
|---|---|---|---|---|
| M1-S01 | Initialise Git; create public repo `ShopOps` (T2); pin tool versions | 1 | No secrets, `_reference/` files or unwanted artifacts tracked; versions pinned (full-history gitleaks scan runs in M1-S03 CI; GitHub CLI dropped 9 Dec) | Done |
| M1-S02 | Repository settings (T2) | 1 | Main protected; PR required (0 required approvals); squash only; secret scanning + push protection; Dependabot | In Progress (reopened 9 Dec: direct push to main accepted, f4e4944) |
| M1-S03 | PR CI v1 (`pr.yml`) | 2 | Gitleaks, markdownlint, actionlint and hook self-tests pass | In Progress |
| M1-S04 | README v1 (CODEOWNERS, PR template dropped 9 Dec) | 1 | README explains the project, architecture and how to run it | Moved to after M3 (Ligesh 9 Dec) |
Requirements: scan the initial commit before publishing · PR checks must pass before merge · least-privilege Actions permissions · third-party actions pinned to commit SHAs · no deployment pipelines yet.
Done when: all changes go through validated PRs; no direct changes to main.

## 5. M2–M6 – planning and execution
Stories are written when each milestone starts, after Claude reviews the repo, completed work, architecture (CONTEXT) and decisions (DECISIONS). Each story follows PLAYBOOK §Templates (Story). Present the backlog for approval; no speculative future stories.

### M2 – Terraform and AWS foundation (current)
Build stacks in dependency order (design per CONTEXT §Target AWS design):
1. Bootstrap: remote state + locking, GitHub OIDC roles, budgets.
2. Network: VPC, subnets, routing, security groups; egress per D3.
3. Data: RDS Postgres + managed secret, DynamoDB tables, restricted access.
4. Edge: Cognito, HTTP API + VPC link, internal ALB and routing, private S3 + CloudFront (TLS at CloudFront/API Gateway default domains, D5).
5. App: ECR, ECS Fargate cluster, task roles, logging.
Requirements: separate stacks by responsibility · apply only through the approved pipeline (plan → approval → apply; controlled destroy), except the bootstrap stack (R3) · fmt, validate, TFLint, Checkov · budgets, tagging, cost controls · verify destruction and orphan check · workloads private unless an approved decision says otherwise.
Exit: infrastructure is reproducible, validated, secured and deployable through the pipeline.

Backlog approved by Ligesh 9 Dec (draft order; est. ~AUD 1 for M2):
| ID | Story | Pts | Acceptance criteria | Status |
|---|---|---|---|---|
| M2-S01 | ADRs for D3 (egress) and D15 (Terraform state) | 1 | Given D3/D15 accepted, when written in DECISIONS per the ADR template, then context, options, decision, consequences and production difference are recorded | Done |
| M2-S02 | Bootstrap stack `infra/bootstrap`: state bucket, GitHub OIDC provider, plan role (read-only) + apply role (`dev` environment only), budget alerts 50/80/100% of AUD 10; `docs/COST.md` started | 2 | Given Ligesh applies from his terminal (R3), when `terraform plan` runs again, then no changes; bucket private, encrypted, versioned, TLS-only; roles trust only `LigeshK/ShopOps` | In Progress |
| M2-S03 | Terraform checks in `pr.yml`: fmt, validate, TFLint, Checkov, plan as PR comment via plan role | 2 | Given a PR touching `infra/`, when CI runs, then all checks pass and the plan is posted | To Do |
| M2-S04 | `infra.yml` (plan to file → `dev` environment approval → apply that plan) + `destroy.yml` (typed confirmation, orphan check) | 2 | Given a merged infra change, when Ligesh approves, then the exact plan is applied; destroy leaves no tagged orphans | To Do |
| M2-S05 | Network stack: VPC 10.10.0.0/16, 2 AZs, public/app/db subnets, IGW, routes, SGs referencing SGs (N3), egress per D3 | 2 | Given the stack is planned, when Checkov runs, then no 0.0.0.0/0 ingress except the edge; db subnets have no internet route | To Do |
| M2-S06 | Data stack: RDS Postgres t4g.micro (private, managed secret, N2), DynamoDB products + cart (on-demand) | 2 | Given the stack is planned, then RDS is not public, accepts only app SGs, and its password exists only in Secrets Manager | To Do |
| M2-S07a | Edge API: Cognito (SRP + refresh, N5), HTTP API + JWT authorizer, VPC link, internal ALB, route allow-list (N11) | 2 | Given the stack is planned, then the ALB is internal and only listed routes reach it | To Do |
| M2-S07b | Edge web: private S3 + CloudFront with OAC (D5, D8) | 1 | Given the stack is planned, then the bucket blocks public access and only CloudFront can read it | To Do |
| M2-S08 | App stack: ECR, ECS cluster, one IAM role per service (N1), log groups (short retention) | 2 | Given the stack is planned, then each service has its own least-privilege role; ECR tags immutable | To Do |
| M2-S09 | AWS window W01: apply all stacks via pipeline → checks → destroy → orphan check → COST.md | 1 | Given Ligesh's T2 yes, when the window ends, then all stacks except bootstrap are destroyed, orphans 0, spend logged | To Do |

### M3 – Application development and integration
Order: product → user → cart → order → React frontend. Define API contracts and integration expectations early (CONTEXT §Reference API contract), even though the frontend comes last.
Per service: requirements → design → implementation → tests → Docker → ECR → deploy → smoke test → cleanup.
Requirements: approved architecture and conventions · API validation and consistent errors · versioned schema migrations · unit, integration and contract tests · health/readiness endpoints, structured logs · images tagged by commit SHA · deploy via the pipeline · cross-service calls, errors and business rules validated.
Final integration story: full business flows — product lookup, cart, order creation, failure scenarios.
Exit: all services and the frontend work together as one application.

### M4 – Production-grade delivery
Build once, promote the same digest · automated, validated DB migrations · rollback and recovery demonstrated · alarms and dashboards · useful metrics, central logging · correlation IDs and diagnostics validated · automated AWS e2e tests · release and ops runbooks.
Exit: release, recovery and operations are repeatable and demonstrated.

### M5 – Reporting and governed AI (separate capabilities)
- Reporting: deterministic admin reports · validated against seed totals · role-based access · unauthorised-access tests.
- AI: model integration and config · controlled retrieval and only explicitly approved app tools · existing auth, authorisation and business rules enforced · golden-dataset evaluation · tests for hallucination, prompt injection, data leakage, unauthorised tool use · core app works with AI disabled. Define evaluation criteria, scoring and thresholds before implementation; add RAG only if a requirement needs it.
Exit: reports accurate and access-controlled; AI evaluated, governed and removable without affecting the core app.

### M6 – Showcase and decommission
Fresh clone configured and demonstrated from README · architecture, infra, CI/CD, security and AI design documented · key decisions and lessons · demo without permanently running AWS resources · destroy all billable infra except approved bootstrap · verify resources and actual spend ≤ AUD 10.
Exit: reproducible demo, complete docs, verified cleanup.
