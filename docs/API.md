# API Documentation

Base URL: API Gateway HTTP API URL from the SAM stack output `ApiUrl`.
All 7 endpoints require `Authorization: Bearer <Cognito ID token>` and are
protected by the API Gateway Cognito JWT authorizer. Identity and role are
read only from validated JWT claims (`sub`, `email`, `name`, `cognito:groups`).

Responses: success `{ "data": ... }`, error
`{ "error": { "code": "...", "message": "..." } }` with HTTP 400/401/403/404/500.
Cross-customer ticket access returns **404** (ticket existence is not leaked).

| # | Endpoint | Who | Description |
|---|----------|-----|-------------|
| 1 | `POST /tickets` | Any signed-in user | Create ticket. Body: `title` (5-200), `description` (10-5000), `category`, `priority` (`Low/Medium/High`), `attachments[]` (`key,fileName,contentType,size`, max 5). Attachment keys must belong to the caller and exist in S3 with matching size/type. Returns `201 {ticket}`. |
| 2 | `GET /tickets` | Customer: own only. Agent: all | Query: `search`, `status`, `priority`, `sort=asc|desc`, `page`, `pageSize` (max 50). Returns `{tickets,total,page,pageSize}`; agents also get `agents[]` for the assignee dropdown. |
| 3 | `GET /tickets/{ticketId}` | Owner or Agent | Returns `{ticket (attachments include short-lived presigned downloadUrl), activity[]}`; agents also get `agents[]`. |
| 4 | `PUT /tickets/{ticketId}` | **Agent only (403 otherwise)** | Body: `status` and/or `assignedAgentId` (must be a Cognito Agent group member, or `null` to unassign). Writes activity events. |
| 5 | `POST /tickets/{ticketId}/comments` | Owner or Agent | Body: `message` (1-2000). Returns `201 {comment}`. |
| 6 | `GET /tickets/{ticketId}/comments` | Owner or Agent | Returns `{comments[]}` oldest first. |
| 7 | `POST /tickets/presigned-url` | Any signed-in user | Body: `fileName`, `contentType` (`image/jpeg|image/png|application/pdf`), `size` (1 byte-5 MB). Returns presigned S3 POST `{url, fields, key}`; the signed policy enforces size range and content type. Upload the file directly to S3 with form fields + `file`. |

Ticket statuses: `Open`, `In Progress`, `Resolved`, `Closed`.
Categories: Technical Support, Billing, Account Access, Hardware, Software, Network, Other.
