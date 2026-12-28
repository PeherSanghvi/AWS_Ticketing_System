// Real AWS implementation of the store interface. Handlers depend only on this
// interface, so unit tests inject an in-memory fake (no AWS needed).
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { CognitoIdentityProviderClient, ListUsersInGroupCommand } from '@aws-sdk/client-cognito-identity-provider';
import { STATUSES } from './validation.js';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const s3 = new S3Client({});
const cognito = new CognitoIdentityProviderClient({});
const T = () => process.env.TICKETS_TABLE;
const C = () => process.env.COMMENTS_TABLE;
const A = () => process.env.ACTIVITY_TABLE;
const BUCKET = () => process.env.ATTACHMENTS_BUCKET;

async function queryAll(params) {
  const items = []; let key;
  do {
    const res = await ddb.send(new QueryCommand({ ...params, ExclusiveStartKey: key }));
    items.push(...(res.Items || [])); key = res.LastEvaluatedKey;
  } while (key);
  return items;
}
export const store = {
  async putTicket(ticket) { await ddb.send(new PutCommand({ TableName: T(), Item: ticket })); },
  async getTicket(ticketId) {
    const res = await ddb.send(new GetCommand({ TableName: T(), Key: { ticketId } }));
    return res.Item || null;
  },
  // Customer list: GSI query, never a scan.
  listTicketsForCustomer: (customerId) => queryAll({ TableName: T(), IndexName: 'CustomerIndex',
    KeyConditionExpression: 'customerId = :c', ExpressionAttributeValues: { ':c': customerId } }),
  listTicketsByStatus: (status) => queryAll({ TableName: T(), IndexName: 'StatusIndex',
    KeyConditionExpression: '#s = :s', ExpressionAttributeNames: { '#s': 'status' },
    ExpressionAttributeValues: { ':s': status } }),
  // Agent "all" list: union of the four StatusIndex queries (no table scan).
  async listAllTickets() {
    const groups = await Promise.all(STATUSES.map((s) => this.listTicketsByStatus(s)));
    return groups.flat();
  },
  async putComment(comment) { await ddb.send(new PutCommand({ TableName: C(), Item: comment })); },
  listComments: (ticketId) => queryAll({ TableName: C(),
    KeyConditionExpression: 'ticketId = :t', ExpressionAttributeValues: { ':t': ticketId } }),
  async putActivity(activity) { await ddb.send(new PutCommand({ TableName: A(), Item: activity })); },
  listActivity: (ticketId) => queryAll({ TableName: A(),
    KeyConditionExpression: 'ticketId = :t', ExpressionAttributeValues: { ':t': ticketId } }),
  async headObject(key) {
    try {
      const res = await s3.send(new HeadObjectCommand({ Bucket: BUCKET(), Key: key }));
      return { size: res.ContentLength, contentType: res.ContentType };
    } catch { return null; }
  },
  // Presigned POST with signed policy: size range + exact content type enforced by S3.
  async createPresignedPost({ key, contentType, maxSize }) {
    const { url, fields } = await createPresignedPost(s3, {
      Bucket: BUCKET(), Key: key, Expires: 300,
      Conditions: [['content-length-range', 1, maxSize], ['eq', '$Content-Type', contentType]],
      Fields: { 'Content-Type': contentType }
    });
    return { url, fields };
  },
  presignedGet: (key, fileName) => getSignedUrl(s3, new GetObjectCommand({
    Bucket: BUCKET(), Key: key,
    ResponseContentDisposition: `attachment; filename="${fileName}"` }), { expiresIn: 900 }),
  async listAgents() {
    const agents = []; let token;
    do {
      const res = await cognito.send(new ListUsersInGroupCommand({
        UserPoolId: process.env.USER_POOL_ID, GroupName: 'Agent', Limit: 60, NextToken: token }));
      for (const u of res.Users || []) {
        const attr = Object.fromEntries((u.Attributes || []).map((a) => [a.Name, a.Value]));
        agents.push({ id: attr.sub, name: attr.name || attr.email || u.Username, email: attr.email || '' });
      }
      token = res.NextToken;
    } while (token);
    return agents;
  }
};
