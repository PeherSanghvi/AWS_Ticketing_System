# ServiceDesk — AWS Serverless Ticketing System

A complete, functional IT helpdesk ticketing system built as a 1-day POC:
**Vue 3 + Vite + Tailwind CSS** frontend, **AWS Lambda (Node.js)** backend,
**API Gateway HTTP API**, **DynamoDB**, **Cognito Hosted UI** authentication
(Customer/Agent roles), **S3** file attachments, and **AWS SAM /
CloudFormation** infrastructure. Linux (Ubuntu/WSL) compatible throughout.

It runs in two explicitly separated modes:

- **Mock mode** — fully local demo with seeded data, no AWS account needed.
- **AWS mode** — real Cognito, API Gateway, Lambda, DynamoDB and S3.
  AWS failures are shown as errors; the app never falls back to mock data.

![Login](docs/screenshots/screen-1-login.png)
![Dashboard](docs/screenshots/screen-2-dashboard.png)
![Create ticket](docs/screenshots/screen-3-create-ticket.png)
![Ticket details](docs/screenshots/screen-4-ticket-details.png)

Design references are in `docs/reference/`; implemented screenshots in
`docs/screenshots/`.

## 1. Project overview

Customers register, sign in, create tickets with attachments, track status
and comment. Agents see all tickets, assign them, update status and reply.
Every change is recorded in a chronological activity timeline.

## 2. Technology stack

| Layer | Technology |
|---|---|
| Frontend | Vue.js 3, Vite, Vue Router, Tailwind CSS 3, Lucide icons |
| Auth | Amazon Cognito User Pool + Hosted UI, OAuth authorization code flow with PKCE (`oidc-client-ts`) |
| API | Amazon API Gateway HTTP API with Cognito JWT authorizer |
| Backend | AWS Lambda, Node.js 20 (see runtime note), AWS SDK v3 |
| Database | Amazon DynamoDB (on-demand) |
| File storage | Amazon S3 (private bucket, presigned URLs) |
| Infrastructure | AWS SAM + CloudFormation |
| Dev environment | Ubuntu Linux / WSL, Git + GitHub |

> **Node.js runtime note:** the assignment specifies Node.js 20, so the SAM
> parameter `LambdaRuntime` defaults to `nodejs20.x`. AWS deprecated
> `nodejs20.x` on **30 April 2026** (no security patches/support), although
> SAM/CloudFormation creation still works until AWS block dates in 2027.
> The code uses no Node-20-only APIs (`engines: >=20`) and is Node 22
> compatible. To switch after approval, deploy with one change:
> `LAMBDA_RUNTIME=nodejs22.x ./scripts/deploy.sh`
> (or `--parameter-overrides LambdaRuntime=nodejs22.x`).

## 3. Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the diagram and
security model. In short:

```
Browser (Vue 3) --PKCE--> Cognito Hosted UI --JWT--> API Gateway (JWT authorizer)
                                                          |
                                                     Lambda x7 (+1 trigger)
                                                    /          |           \
                                              DynamoDB x3     S3      Cognito groups
```

## 4. Project structure

```
frontend/          Vue 3 + Vite + Tailwind app
  src/views/       Login, Dashboard, Ticket details, Auth callback
  src/components/  Layout, create-ticket modal, badges, toasts
  src/services/    api.js (mock/aws switch), mockApi, awsApi, auth, config
backend/
  src/handlers/    7 endpoint Lambdas + Cognito PostConfirmation trigger
  src/lib/         auth claims, validation, store (DynamoDB/S3/Cognito), http
  tests/           node:test unit tests with mocked store
infrastructure/    SAM template.yaml (27 resources) + samconfig example
scripts/           setup, install, run-local, test, sam-build, deploy,
                   configure-frontend-env, create-agent, cleanup
docs/              API, DATABASE, ARCHITECTURE, TESTING_REPORT,
                   IMPLEMENTATION_STATUS, reference/, screenshots/
```

## 5. Linux installation (Ubuntu / WSL)

```bash
sudo apt update && sudo apt install -y git curl unzip
# Node.js 20 LTS (NodeSource) - or use nvm
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node --version && npm --version && git --version
```

Only needed later for AWS deployment:

```bash
# AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o awscliv2.zip
unzip awscliv2.zip && sudo ./aws/install && aws --version
# AWS SAM CLI
curl -L https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-linux-x86_64.zip -o sam.zip
unzip sam.zip -d sam-install && sudo ./sam-install/install && sam --version
```

## 6. Run locally (mock mode, no AWS needed)

```bash
git clone https://github.com/PeherSanghvi/AWS_Ticketing_System.git
cd AWS_Ticketing_System
chmod +x scripts/*.sh   # in case executable bits were lost in transfer
./scripts/install.sh
./scripts/run-local.sh        # http://localhost:5173
```

Demo logins (mock mode only, any password): `customer@demo.local`
(Customer, sees own 8 tickets) and `agent@demo.local` (Agent, sees all 14).
The Customer/Agent tab only pre-fills the demo email; role always comes
from the signed-in user (in AWS mode, from the Cognito group claim).

Production frontend build: `cd frontend && npm run build` (output `dist/`).

## 7. AWS account configuration

1. Create/use a personal AWS account; enable MFA on the root user and use an
   IAM user/role with admin access for this POC (or least-privilege deploy
   permissions).
2. Configure credentials securely — never commit them:
   `aws configure` (or `aws sso login` with IAM Identity Center).
3. Verify: `aws sts get-caller-identity`.

## 8. Deploy to AWS

```bash
./scripts/sam-build.sh        # sam validate + sam build
COGNITO_DOMAIN_PREFIX=servicedesk-yourname-2026 ./scripts/deploy.sh
```

`CognitoDomainPrefix` must be globally unique. The deploy script creates the
stack `servicedesk-poc` in `ap-south-1` (override with `AWS_REGION`,
`STACK_NAME`), prints outputs, and writes `frontend/.env` for AWS mode.
Then run the frontend against real AWS:

```bash
cd frontend && npm run dev    # http://localhost:5173 (AWS mode)
```

To host the frontend publicly later, build (`npm run build`) and upload
`dist/` to S3 + CloudFront, then redeploy with `AllowedOrigin`,
`CallbackUrl` and `LogoutUrl` parameters set to the public URL.

## 9. Environment variables

See `.env.example` / `frontend/.env.example` (placeholders only; real
`.env` files are git-ignored). Key values: `VITE_APP_MODE` (`mock`|`aws`),
`VITE_AWS_REGION`, `VITE_API_BASE_URL`, `VITE_COGNITO_USER_POOL_ID`,
`VITE_COGNITO_CLIENT_ID`, `VITE_COGNITO_DOMAIN`,
`VITE_LOGIN_CALLBACK_URL`, `VITE_LOGOUT_CALLBACK_URL`,
`VITE_GOOGLE_FEDERATION` (`true` only if Google federation is configured in
Cognito — the Google button is hidden otherwise).

## 10. Customer and Agent setup

- **Customer:** self-register via "Create an account" (Cognito Hosted UI,
  email verification). A PostConfirmation Lambda automatically adds new
  users to the `Customer` group only.
- **Agent:** an admin grants access after the user has registered:
  `./scripts/create-agent.sh agent@example.com`
  The user must log out and back in to receive the Agent role. Nobody can
  grant themselves Agent access from the app.

## 11. API documentation

All 7 endpoints, request/response formats and authorization rules:
[docs/API.md](docs/API.md). Database design: [docs/DATABASE.md](docs/DATABASE.md).

## 12. Testing

```bash
./scripts/test.sh   # backend unit tests + frontend tests + production build
```

Results and the full test-case table: [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md).
Stage-by-stage progress: [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md).

## 13. Troubleshooting

| Problem | Fix |
|---|---|
| `sam: command not found` | Install SAM CLI (section 5) |
| Deploy fails: domain already exists | Choose a different `COGNITO_DOMAIN_PREFIX` |
| Login redirects to error page | Callback URL in `.env` must exactly match the SAM `CallbackUrl` parameter |
| API returns 401 | Session expired — log out/in; check `VITE_COGNITO_*` values match stack outputs |
| CORS error in browser | Redeploy with `AllowedOrigin` set to your exact frontend origin |
| Tickets list empty in AWS mode | Expected for a new Customer; create a ticket or sign in as Agent |
| Attachment upload fails | Only JPG/PNG/PDF up to 5 MB; check bucket CORS origin matches frontend origin |

## 14. Costs, Free Tier and cleanup

Designed for a low-cost one-day POC: DynamoDB on-demand (pay per request,
Free Tier covers 25 GB + request allowances), Lambda + API Gateway HTTP API
(generous free tiers), Cognito (free for first 10,000 MAU with standard
features), S3 (small storage/request costs), CloudWatch logs retained
7 days. Typical POC usage should cost **near zero**, but AWS pricing and
Free Tier eligibility depend on your account age/plan — check the AWS
Billing console and set a budget alert. **Nothing here was deployed by the
authors; you deploy to your own account.**

Delete everything when done:

```bash
./scripts/cleanup.sh   # empties attachment bucket, deletes the stack
```

Verify in the AWS console that the stack, tables, bucket and user pool are gone.

## License

POC / educational project.
