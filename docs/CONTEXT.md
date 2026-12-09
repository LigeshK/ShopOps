# CONTEXT: facts, design, requirements, cost

## Facts
- Goal: a deployable, industry-standard AWS e-commerce platform with a governed AI module, built in small verified stories.
- Code: own implementation in the public GitHub repo `ShopOps` (local E:\aws_ecom). The course "Build eCommerce Application on AWS" is design reference only (D10).
- AWS account: personal, paid (no Free Tier) · ap-southeast-2 · ≤ AUD 10 in total · resources exist only during short windows.
- Environments: `local` (Docker, everyday development) and `dev` (AWS, only during windows). "Promote" means the image digest built and tested in CI is the one deployed.
- Toolchain: Terraform ≥ 1.10, AWS CLI v2, Docker, Python 3.12, Node LTS (hooks, frontend). Exact versions pinned in M1-S01 (PLAYBOOK §Engineering standards).
- End state (M6): README with diagrams · one-command local run · deploy and destroy only through pipelines · ADRs · runbooks · test, scan and cost evidence · demo recording.
- Whiteboard: https://claude.ai/artifact/Tk9mGWYgSMsLAXh3xGYhQ1

## Reference API contract (from the course — rebuild, don't copy)
| Service | Port | Data | Routes |
|---|---|---|---|
| product | 8001 | DynamoDB products | GET /products · GET /products/{id} · PUT /products/{id}/inventory (internal only) |
| cart | 8002 | DynamoDB cart | GET, DELETE /cart · POST /cart/items · PUT, DELETE /cart/items/{pid} |
| user | 8003 | Postgres users | POST, GET, PUT /users/profile · GET /users/{id} · GET /users/cognito/{sub} |
| order | 8004 | Postgres orders, order_items | POST, GET /orders · GET /orders/{id} · calls user, cart, product · publishes order event |
Frontend: React SPA; Cognito sign-in; product list, cart, checkout, order history.

## Target AWS design
- Network: VPC 10.10.0.0/16, 2 AZs; public, app and db subnets (/24 per AZ); internet gateway, no NAT (D3).
- Edge: private S3 + CloudFront (origin access control), default domain (D5, D8).
- Auth: Cognito user pool, email sign-in, SRP + refresh tokens only.
- API: HTTP API with JWT authorizer → VPC link → internal ALB → target group per service (/products*, /cart*, /user*, /order*); `/health` on each.
- Compute: ECS Fargate ARM64, 0.25 vCPU / 0.5 GB, 1 task per service.
- Data: DynamoDB on-demand (products, cart) · RDS Postgres t4g.micro, single-AZ, private, managed secret.
- Events: SNS → email + SQS shipping queue with DLQ (D4).
- Terraform: `bootstrap` stack (state bucket, GitHub OIDC roles) kept; `network`, `data`, `edge`, `app` (later `ai`) stacks destroyable; tags Project=shopops, Env, Window.
- Later (M5): reporting service + governed AI module on the same ALB, admin-only.

## Requirements (lessons from the course review — built in from day one)
- N1 One least-privilege IAM role per service.
- N2 Postgres: owner role runs migrations; app user has data access only; password in a managed secret.
- N3 Security groups reference security groups; nothing open to 0.0.0.0/0 except the edge.
- N4 CORS limited to the CloudFront origin.
- N5 Cognito: SRP + refresh only; no password auth flow.
- N6 Images: built by pipeline only, tagged by git SHA, deployed by digest.
- N7 No bastion or SSH; ECS Exec and smoke tests instead.
- N8 Order events: DLQ + alarm (outbox later).
- N9 No NAT gateway.
- N10 No console changes: everything through Terraform and pipelines (the bootstrap stack is applied once by Ligesh, R3).
- N11 API: route allow-list; JWT verified; user identity comes from the token `sub`, never from client headers.
- N12 Config per environment (SSM / env vars); no hard-coded region, IDs or URLs.
- N13 Placing an order is consistent: stock and order succeed or fail together.
- N14 Seed data and images are our own or free-licence, and optimised (small files).

## Cost (USD, indicative, priced 2 Dec 2026 — re-price before each window)
ALB ~0.025/hr + LCU · Fargate ~0.04/vCPU-hr + 0.0045/GB-hr (Sydney slightly higher) · RDS t4g.micro ~0.025/hr · public IPv4 0.005/hr each · no NAT. Target ≈ 0.12–0.13/hr with 4 tasks running. Convert to AUD at the current rate before each window; record rate and date in docs/COST.md.

## Open questions
- Q4 Any notification beyond SNS email?
