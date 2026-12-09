# ShopOps
An e-commerce platform on AWS: 4 FastAPI microservices and a React single-page app on ECS Fargate, built incrementally with Terraform and GitHub Actions. A governed AI module follows later.

**Status:** M0 — repository and Claude Code setup. See [docs/PROGRESS.md](docs/PROGRESS.md).

## Repository map
| Path | Purpose |
|---|---|
| CLAUDE.md | rules for Claude Code |
| docs/ | progress, roadmap, design, decisions, playbook, step evidence |
| .claude/ | Claude Code settings and hooks (M0) |
| .github/ | CI/CD workflows (from M1) |
| infra/ | Terraform stacks (from M2) |
| services/, frontend/ | application code (from M3) |
