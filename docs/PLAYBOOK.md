# PLAYBOOK: how work is done

## Story flow (roles: CLAUDE.md)
1. Start: read PROGRESS → NEXT story; check Ready.
2. Plan: options + recommendation; files, resources, tests, cost, rollback → Ligesh approves (T1).
3. Build: Ligesh builds and commits; Claude helps when asked.
4. Verify: run the checks for what changed; evidence mapped to AC → docs/steps/<ID>.md. Report anything NOT RUN; never skip silently.
5. Gap check + review (Claude Code or the claude.ai reviewer): anything missed is listed before the story is closed.
6. AWS stories only: deploy in a window (below).
7. Hand-off: Claude drafts the PROGRESS update (state, NEXT, spend); Ligesh accepts it.
Status (recorded in the ROADMAP Status column): To Do → In Progress → In Review → Done.

## Ready / Done
- Ready: AC in Given/When/Then · dependencies done · cost known · ≤5 files (else split) · approvals named.
- Done: AC met with real output · relevant automated tests pass · security impact reviewed · lint and scans clean or triaged · no secrets or unwanted files committed · only in-scope files changed · docs updated (architecture deviations recorded in DECISIONS and approved) · deployment evidence captured · AWS cost and cleanup verified (clean orphan check). A story is done only after validation, not when code is generated.

## AWS window
Pre-flight (stacks, hours, AUD estimate, pricing date) → T2 yes → pipeline apply → smoke / e2e test → pipeline destroy → orphan check (tags, ENIs/EIPs, snapshots, log groups, ECR) → log in docs/COST.md.
Budget alerts at 50/80/100% only warn; destroying the resources is what stops spend.

## Pipelines (GitHub Actions — added milestone by milestone)
| Workflow | Trigger | Does | From |
|---|---|---|---|
| pr.yml | pull request | lint (markdownlint, actionlint) · hook self-tests · unit tests · secret scan (gitleaks) · dependency audit (pip-audit, npm audit) · SAST (CodeQL) · IaC scan (tflint, checkov) · terraform plan as PR comment · image build + Trivy scan | M1, grows |
| infra.yml | manual / merge with infra changes | terraform plan to file → GitHub environment approval → apply that exact plan | M2 |
| destroy.yml | manual, typed confirmation | destroy ai → app → data → edge/network (bootstrap kept) → orphan check | M2 |
| build.yml | merge to main | build ARM64 images once, tag git SHA, push to ECR, SBOM | M3 |
| deploy.yml | after build / manual | DB migration task → ECS deploy by digest (circuit-breaker rollback) → S3 sync + CloudFront invalidation → smoke test | M3 |
Standards: OIDC only (separate read-only plan role and apply role) · `permissions: {}` then the minimum per job · actions pinned to commit SHA · one concurrency group per environment · path filters · build once, promote the same digest · no manual console changes.

## Engineering standards
- Local: one command (`docker compose up`) runs the services with Postgres and DynamoDB Local; M3 development needs no AWS.
- Git (Ligesh's): Conventional Commits suggested (`type(<ID>): summary`); `_reference/` and secrets never committed.
- Terraform: one stack per layer, each destroyable · one state per env × stack · plan to file, apply that file · tags on everything.
- Tool versions (M1-S01): Node 24 (hooks; M1-S03 CI uses the same) · Terraform `~> 1.15` (set as `required_version` in each stack from M2) · Python not pinned until D16 (M3).
- Containers: non-root · HEALTHCHECK · slim base · ARM64 · immutable tags.
- Python: FastAPI, typed models, pytest + httpx, ruff, Alembic migrations.
- Frontend: lint + build in CI; config injected per environment at build time.
- Security: requirements N1–N14 (CONTEXT); threat model in CONTEXT §Threats from M2, kept current.
- Observability: correlation ID · liveness vs readiness vs dependency health · actionable alarms · short log retention.

## Templates
- ADR (DECISIONS): `D<nn> title · Proposed|Accepted · date · Context · Options · Decision · Consequences (+ production difference)`
- Story: `<ID> · title · points · objective · deps · scope · AC (Given/When/Then) · validation commands + expected evidence · security + cost impact · rollback/cleanup · files`
- Step note (docs/steps/<ID>.md): changed · evidence · debt · notes
- Window log (docs/COST.md): `W<nn> date purpose · est AUD · apply ✔/✘ · destroy ✔ · orphans · actual AUD · total x/10`
- T2 ask: `APPROVAL: action · env · cost ~AUD (pricing date) · reversible? · rollback`
