# Implementation Status

Progress checklist for the AWS Serverless Ticketing System POC.
No AWS deployment has been performed; deployment is done by the account
owner from Ubuntu Linux using `scripts/deploy.sh`.

- [x] Stage 1 - Project initialization (Vue 3/Vite/Tailwind, mock+AWS modes)
- [x] Stage 2 - Complete UI/UX (4 screens matching reference images)
- [x] Stage 3 - Cognito authentication design + frontend PKCE + groups (infra in SAM; live test pending deployment)
- [x] Stage 4 - DynamoDB schema (3 tables, GSIs, on-demand)
- [x] Stage 5 - Lambda backend + API Gateway (7 endpoints, JWT authorizer in SAM)
- [x] Stage 6 - S3 attachments (presigned POST policy, verification, presigned GET)
- [x] Stage 7 - Frontend/backend integration (API service layer, env config)
- [x] Stage 8 - SAM infrastructure + Linux deployment scripts
- [x] Stage 9 - QA: unit tests, browser E2E, screenshots, visual comparison, testing report
- [x] Stage 10 - Documentation + GitHub push (see README; repo PeherSanghvi/AWS_Ticketing_System)

## Node.js runtime decision

Assignment specifies Node.js 20: SAM parameter `LambdaRuntime` defaults to
`nodejs20.x` (AllowedValues `nodejs20.x`, `nodejs22.x`). `nodejs20.x` was
deprecated 30 Apr 2026 (no security patches); SAM/CloudFormation creation
still works until AWS block dates in 2027. Code is Node 22 compatible
(`engines >=20`, no 20-only APIs). Switch only with owner approval:
`LAMBDA_RUNTIME=nodejs22.x ./scripts/deploy.sh`.

## Per-stage summary

### Stage 1 - Initialization
Features: project structure (frontend/backend/infrastructure/scripts/tests/
docs), Vue 3 + Vite + Tailwind 3 + Vue Router + lucide icons, reusable
components, API/auth services, `VITE_APP_MODE=mock|aws` separation (AWS mode
never falls back to mock). Files: frontend config, `src/services/*`,
`.gitignore`, `.env.example`. Tests: npm install OK, production build OK.

### Stage 2 - UI/UX
Features: login (Customer/Agent tabs, show/hide password, forgot/create,
decorative tiles, Google only if federation flag), dashboard (blue top bar,
icon sidebar, search/sort/filter/pagination, table with flag priorities and
initials avatars, skeletons/empty/error states), create-ticket modal
(validation, priority pills, drag-drop upload with preview/progress),
ticket details (breadcrumb, header card, description/attachments, activity
timeline, comments, Details/Timeline cards, agent Edit). Tests: browser
E2E + screenshot comparison against `docs/reference/`; fixes listed in
TESTING_REPORT.

### Stages 3-6 - Auth, database, backend, S3
Features: Cognito claims-only identity/RBAC, Customer/Agent groups,
PostConfirmation -> Customer only; DynamoDB 3 tables + CustomerIndex/
StatusIndex; 7 Lambda endpoints with validation, consistent JSON,
400/401/403/404/500, ownership checks, agent-only update with assignee
validated against Agent group, activity logging, structured logs; S3
presigned POST with signed size/type policy, per-user keys, HeadObject
verification on create, presigned GET downloads. Tests: backend
`node:test` 17/17 with mocked store; frontend vitest 5/5.

### Stage 7 - Integration
Features: token handling (Cognito ID token via PKCE), authenticated API
calls, all screens wired to the service layer, upload progress, env-var
configuration, mock mode without credentials. Tests: browser E2E full
customer + agent workflow in mock mode (10 checks, all pass); production
build passes. Live AWS integration pending deployment.

### Stage 8 - Infrastructure & scripts
Features: SAM template (27 resources: Cognito pool/client/domain/groups,
3 DynamoDB tables, private S3 bucket, HTTP API + JWT authorizer, 8 Lambdas,
least-privilege IAM, 7-day log retention, frontend outputs) and 9 Ubuntu
bash scripts (setup/install/run-local/test/sam-build/deploy/
configure-frontend-env/create-agent/cleanup). Tests: YAML parse OK,
cfn-lint clean, `bash -n` OK on all scripts. `sam validate` pending (SAM
CLI unavailable in build environment; run `./scripts/sam-build.sh` locally).

### Stage 9 - QA
Features: TESTING_REPORT with 31 test cases, 4 screenshots compared with
references and inconsistencies fixed. Pending: live AWS validation list in
TESTING_REPORT.

### Stage 10 - GitHub & documentation
Features: README (14 sections), API/DATABASE/ARCHITECTURE docs, reference +
screenshot images, stage-wise local git commits, secret scan before push. GitHub upload via
the Muse GitHub connector snapshot push (UTF-8 text files, stage-wise
commits): PNG reference/screenshot images and script executable bits cannot
be transferred that way - add the PNGs with a normal `git push` from a local
clone and run `chmod +x scripts/*.sh` after cloning.
