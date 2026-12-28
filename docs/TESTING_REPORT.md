# Final Testing Report

Environment: Linux (Ubuntu-compatible), Node.js (local runtime), Vue 3 +
Vite production build, headless Chromium (Playwright) for browser tests and
screenshots. **No live AWS deployment was performed** (by design); AWS-only
items are listed as pending validation at the bottom. No test results are
fabricated - every "Pass" below was executed locally.

## Screenshots (mock mode, compared against docs/reference/)

- Login: ![Login](screenshots/screen-1-login.png)
- Dashboard: ![Dashboard](screenshots/screen-2-dashboard.png)
- Create ticket: ![Create](screenshots/screen-3-create-ticket.png)
- Ticket details: ![Details](screenshots/screen-4-ticket-details.png)

Visual comparison notes: layouts, blue `#0866F5` top bar, narrow icon
sidebar (dashboard) / labelled MAIN sidebar (details), light-blue table
header, flag priorities, initials avatars, modal and detail cards match the
references. Deliberate deviations (approved): Customer/Agent portal labels
instead of Technician/Support; Google button hidden unless
`VITE_GOOGLE_FEDERATION=true` (federation not configured); sidebar contains
only functional Home/Tickets items (no dead Customers/Knowledge Base/
Reports/Settings modules); priorities limited to Low/Medium/High per spec;
Category dropdown added to the create modal per spec; image-only fields
(Impact/Urgency/Tags/Due date) omitted as they are outside the data model;
initials avatars instead of external photos; a clearly-labelled demo-mode
badge/pill appears only in mock mode. Fixes from the comparison pass:
search-icon padding overlap, demo pill wrapping, seed comment timestamp
preceding ticket creation, missing favicon (404).

## Test cases

| # | Test case | Expected | Actual | Result |
|---|-----------|----------|--------|--------|
| 1 | Frontend dependency install | Installs without errors | Installed (npm) | Pass |
| 2 | Frontend production build | `vite build` succeeds | Built, 1595 modules, dist generated | Pass |
| 3 | Frontend unit tests (vitest) | File validation + formatting pass | 5/5 passed | Pass |
| 4 | Backend unit tests (node:test, mocked store) | All 7 endpoints + auth/RBAC/errors | 17/17 passed | Pass |
| 5 | 401 without JWT claims | 401 UNAUTHORIZED | 401 | Pass |
| 6 | Customer self-grant Agent via body | Ignored; identity from claims; PUT 403 | As expected | Pass |
| 7 | Create ticket + CREATED activity | 201, status Open, activity written | As expected | Pass |
| 8 | Invalid ticket input | 400 | 400 | Pass |
| 9 | Attachment owned by another user | 400 | 400 | Pass |
| 10 | Verified own attachment + download URL | Presigned URL in detail | As expected (mocked S3) | Pass |
| 11 | Missing ticket ID | 404 | 404 | Pass |
| 12 | Cross-customer ticket/comment access | Denied (404, no existence leak) | 404 | Pass |
| 13 | Customer list scope / Agent list + agents[] | Own only / all + agents | As expected | Pass |
| 14 | Search, status/priority filter, pagination, bad filter | Correct subsets; 400 on bad status | As expected | Pass |
| 15 | Agent status+assignee update | 200 + STATUS_CHANGED/ASSIGNED activity | As expected | Pass |
| 16 | Non-agent assignee / invalid status | 400 | 400 | Pass |
| 17 | Comment add/list + activity; empty comment | 201, listed; 400 empty | As expected | Pass |
| 18 | Presigned URL: valid / bad type / >5MB | Key under caller prefix; 400; 400 | As expected (mocked S3) | Pass |
| 19 | Store failure | 500 generic, no internal detail leaked | As expected | Pass |
| 20 | Browser E2E: protected route | Redirects to /login | Redirected | Pass |
| 21 | Browser E2E: customer login scope | "My Tickets (8)" | Shown | Pass |
| 22 | Browser E2E: create validation + create + toast + refresh | Error shown, then created, count 9 | As expected | Pass |
| 23 | Browser E2E: search | Filters to 1 ticket | 1 row | Pass |
| 24 | Browser E2E: customer has no Edit button; comment works | Hidden; comment added | As expected | Pass |
| 25 | Browser E2E: agent login, edit status/assignee, activity | Updated + timeline event | As expected | Pass |
| 26 | Browser E2E: status filter Closed | 2 tickets | 2 rows | Pass |
| 27 | Console errors during screenshot run | None from app code | Only sandbox font-fetch failure (Inter falls back); favicon 404 fixed | Pass |
| 28 | SAM template YAML parse | Valid, 27 resources, 6 outputs | Valid | Pass |
| 29 | cfn-lint on SAM template | No errors | Clean (exit 0, no findings) | Pass |
| 30 | Bash script syntax (`bash -n`, 9 scripts) | All valid | All OK | Pass |
| 31 | Secret scan before commit/push | No .env/credentials/tokens/node_modules/dist | Clean (see IMPLEMENTATION_STATUS) | Pass |

## Errors identified and fixed during development

1. `node --test tests/` failed on newer Node - changed to `node --test tests/*.test.js`; 17/17 then passed.
2. Search input icon overlapped placeholder (CSS cascade) - fixed padding.
3. Seed comment timestamp preceded ticket creation - fixed seed dates.
4. Demo-mode pill wrapped to two lines - shortened text.
5. Favicon 404 in console - added inline SVG favicon.
6. Screenshot script: Escape closed modal before Cancel click - script fixed (app behaviour was correct).

## Pending live AWS validation (requires deployment by the account owner)

- `sam validate` / `sam build` / `sam deploy` with real AWS credentials
  (SAM CLI was not available in the build environment; template was
  validated with YAML parsing + cfn-lint instead).
- Cognito Hosted UI registration, email verification, login/logout,
  forgot-password, PKCE callback, PostConfirmation Customer-group assignment.
- API Gateway JWT authorizer accepting Cognito ID tokens end-to-end.
- Real DynamoDB queries (CustomerIndex/StatusIndex), S3 presigned POST
  upload + presigned GET download in a browser (CORS), agent assignment via
  `scripts/create-agent.sh`, CloudWatch logs.
- Confirm `nodejs20.x` creation still succeeds at deploy time; if AWS blocks
  it, switch with `LAMBDA_RUNTIME=nodejs22.x` (owner approval required).
