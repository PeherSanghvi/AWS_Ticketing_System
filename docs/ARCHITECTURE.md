# Architecture

```mermaid
flowchart LR
  U[User browser] -->|Vue 3 + Vite + Tailwind| FE[Frontend]
  FE -->|Authorization code + PKCE| COG[Cognito Hosted UI]
  COG -->|ID token JWT| FE
  FE -->|Bearer JWT| API[API Gateway HTTP API<br/>Cognito JWT authorizer]
  API --> L[Lambda functions<br/>Node.js, 7 endpoints]
  L --> DDB[(DynamoDB<br/>Tickets / Comments / Activity)]
  L --> S3[(S3 private bucket<br/>presigned POST/GET)]
  L -->|ListUsersInGroup| COG
  COG -->|PostConfirmation trigger| PC[Lambda: add to Customer group]
  SAM[SAM / CloudFormation] -. provisions .-> API
  SAM -. provisions .-> L
  SAM -. provisions .-> DDB
  SAM -. provisions .-> S3
  SAM -. provisions .-> COG
```

## Modes
- **Mock mode** (`VITE_APP_MODE=mock`): fully local demo with seeded data
  (14 tickets, demo Customer/Agent users). No AWS account needed.
- **AWS mode** (`VITE_APP_MODE=aws`): real Cognito + API Gateway + Lambda +
  DynamoDB + S3. AWS failures surface as errors; the app never silently
  falls back to mock data.

## Security model
- Role comes only from the `cognito:groups` JWT claim. The Customer/Agent
  portal tab on the login screen never grants permissions.
- New sign-ups are added to the **Customer** group by a PostConfirmation
  Lambda. **Agent** is granted by an admin only (`scripts/create-agent.sh`).
- Customers can read/comment only on their own tickets (cross-customer
  access returns 404). Only agents can change status/assignee, and the
  assignee must be a real Agent group member.
- Attachments: private bucket, public access blocked, presigned POST policy
  enforces type + 5 MB limit in S3, keys are namespaced per user, ticket
  creation re-verifies each object with HeadObject, downloads use 15-minute
  presigned GET URLs issued after the ownership check.
- Least-privilege IAM per Lambda (SAM policy templates scoped to the exact
  tables/bucket), CloudWatch log retention 7 days, no secrets in code or git.
