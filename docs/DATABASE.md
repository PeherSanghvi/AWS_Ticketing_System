# DynamoDB Design

All tables use **PAY_PER_REQUEST** (on-demand) billing: no provisioned
capacity to pay for while idle, and well inside Free Tier allowances for a
one-day POC. Server-side encryption is enabled.

## Tickets (`servicedesk-tickets`)
- Partition key: `ticketId`
- GSI `CustomerIndex`: PK `customerId`, SK `createdAt` - customer ticket list
- GSI `StatusIndex`: PK `status`, SK `createdAt` - agent list/filter by status
- Attributes: `ticketId, title, description, category, priority, status,
  customerId, customerName, assignedAgentId, assignedAgentName,
  attachments[{key,fileName,contentType,size}], createdAt, updatedAt`

## Comments (`servicedesk-comments`)
- PK `ticketId`, SK `sortKey` = `<createdAt>#<commentId>` (chronological query)
- Attributes: `commentId, ticketId, authorId, authorName, authorRole, message, createdAt`

## Activity (`servicedesk-activity`)
- PK `ticketId`, SK `sortKey` = `<createdAt>#<activityId>`
- Attributes: `activityId, ticketId, action (CREATED|STATUS_CHANGED|ASSIGNED|COMMENT_ADDED),
  performedBy, performedById, previousValue, newValue, createdAt`

## Access patterns & honest limitations
- Customer list: `CustomerIndex` query (no scan). Agent list: `StatusIndex`
  query per status (4 queries unioned for "all"), no table scan.
- Search (title/ID/customer substring), priority filter, sorting and
  page/pageSize pagination are applied in the Lambda after the scoped GSI
  query. DynamoDB has no substring search; for this POC dataset (hundreds of
  tickets) this is fine, but at large scale use OpenSearch or a search index
  and cursor (`LastEvaluatedKey`) pagination instead.
- Orphaned uploads: files uploaded to S3 but never attached to a ticket stay
  under `uploads/<userSub>/`. They are private and tiny for a POC; delete
  them manually or add an S3 lifecycle rule for the `uploads/` prefix if the
  project grows (a blanket expiry would also delete attached files, so it is
  intentionally not enabled). Incomplete multipart uploads abort after 1 day.
