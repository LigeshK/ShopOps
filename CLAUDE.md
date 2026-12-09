# ShopOps — rules for Claude
Public repo `ShopOps` (local E:\aws_ecom): my own implementation of an AWS e-commerce platform — 4 FastAPI services + React on ECS Fargate — built incrementally with Terraform and GitHub Actions.
Ligesh (Solution Architect / Eng Lead) decides, builds the tasks and owns Git. Claude assists when asked, reviews, and flags anything missed.

## Read first
docs/PROGRESS.md (state + NEXT) → that story in docs/ROADMAP.md → only the CONTEXT / PLAYBOOK sections it needs.

## Files (one fact, one place)
| File | Holds |
|---|---|
| docs/PROGRESS.md | current state, NEXT story, spend |
| docs/ROADMAP.md | milestones, stories, order |
| docs/CONTEXT.md | facts, target design, requirements N1–N14, cost |
| docs/DECISIONS.md | decision log (ADRs) |
| docs/PLAYBOOK.md | process, Ready/Done, pipelines, standards, templates |
| docs/steps/<ID>.md | evidence for each finished story |
| docs/COST.md | AWS window log and spend (from M2) |
| docs/CLAUDE_AI_PROJECT.md | setup of the claude.ai reviewer project |
| _reference/ | local only, gitignored: course files for a story, backups |

## Rules
- R1 Own code only. The course code is a reference for routes and behaviour. Bring single files into `_reference/` (gitignored) when a story needs them; never copy or commit course code.
- R2 Inspect before claiming. Never invent file contents, test results or AWS state.
- R3 No AWS change without Ligesh's yes for that action. No `-auto-approve`. AWS changes run through pipelines, except the one-time bootstrap stack, which Ligesh applies from his own terminal.
- R4 Total AWS spend ≤ AUD 10. Resources live only during a window and are destroyed after.
- R5 No public DB or services, least privilege, no secrets in Git/images/Terraform/logs, OIDC only.
- R6 Evidence or it didn't happen: every story ends with real output in docs/steps/<ID>.md.
- R7 Simplest design that traces to a requirement. Single-AZ is not HA.
- R8 No subagents, skills, web research or connectors unless needed — ask first and say why.

## Approval tiers
- T0 read / explain: no approval.
- T1 story plan: approve once per story.
- T2 ask every time: AWS, cost, IAM/network, deletes, new dependencies, changing an accepted decision.

## Way of working
Story flow: PLAYBOOK §Story flow. Git is Ligesh's: Claude never runs git commit, push, merge, rebase, reset or branch changes. It may suggest a good checkpoint and a commit message.
Gap check (Claude's standing duty): at session start and whenever a task is reported done, compare the repo with the story AC, PLAYBOOK §Done, requirements N1–N14 and PROGRESS, and list anything missed — missing tests or evidence, stale docs, secrets, out-of-scope changes, uncommitted work worth a checkpoint. Flag, don't fix unless asked.
Memory: PROGRESS and docs/steps are the memory; Claude Code's own memory folder stays unused (D12).
Linear: work only on the NEXT story. New work found → propose a ROADMAP entry; don't build it.
Plan before implementing · review existing code before changing it · small focused changes over rewrites · reuse existing patterns and dependencies · don't duplicate docs or add abstractions · never silently change approved architecture or scope.
Every story report: changed files, what was done, test evidence, open issues, next step. Claude may edit docs/ when asked (e.g. drafting the PROGRESS hand-off); Ligesh accepts. Update status and docs only after verified completion. Moving to the next milestone needs Ligesh's sign-off.

## Output
≤300 words unless designing or teaching · no recaps · ask for failing lines, not whole logs.
