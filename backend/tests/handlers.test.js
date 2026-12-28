import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler as createTicket } from '../src/handlers/createTicket.js';
import { createHandler as listTickets } from '../src/handlers/listTickets.js';
import { createHandler as getTicket } from '../src/handlers/getTicket.js';
import { createHandler as updateTicket } from '../src/handlers/updateTicket.js';
import { createHandler as addComment } from '../src/handlers/addComment.js';
import { createHandler as listComments } from '../src/handlers/listComments.js';
import { createHandler as presignedUrl } from '../src/handlers/presignedUrl.js';

function fakeStore() {
  const s = { tickets: new Map(), comments: [], activity: [], objects: new Map(),
    agents: [{ id: 'agent-1', name: 'Rahul Verma', email: 'rahul@x.local' }] };
  s.putTicket = async (t) => s.tickets.set(t.ticketId, structuredClone(t));
  s.getTicket = async (id) => s.tickets.get(id) ? structuredClone(s.tickets.get(id)) : null;
  s.listTicketsForCustomer = async (cid) => [...s.tickets.values()].filter((t) => t.customerId === cid);
  s.listTicketsByStatus = async (st) => [...s.tickets.values()].filter((t) => t.status === st);
  s.listAllTickets = async () => [...s.tickets.values()];
  s.putComment = async (c) => s.comments.push(c);
  s.listComments = async (tid) => s.comments.filter((c) => c.ticketId === tid);
  s.putActivity = async (a) => s.activity.push(a);
  s.listActivity = async (tid) => s.activity.filter((a) => a.ticketId === tid);
  s.headObject = async (k) => s.objects.get(k) || null;
  s.createPresignedPost = async ({ key }) => ({ url: 'https://s3.example/upload', fields: { key } });
  s.presignedGet = async (key) => `https://s3.example/${key}?sig=test`;
  s.listAgents = async () => s.agents;
  return s;
}
const ev = (user, extra = {}) => ({
  requestContext: user ? { authorizer: { jwt: { claims: {
    sub: user.id, email: user.email, name: user.name,
    'cognito:groups': `[${user.role}]` } } } } : {},
  pathParameters: {}, queryStringParameters: {}, ...extra });
const body = (obj) => ({ body: JSON.stringify(obj) });
const custA = { id: 'cust-a', name: 'Priya Sharma', email: 'priya@x.local', role: 'Customer' };
const custB = { id: 'cust-b', name: 'Amit Patel', email: 'amit@x.local', role: 'Customer' };
const agent = { id: 'agent-1', name: 'Rahul Verma', email: 'rahul@x.local', role: 'Agent' };
const validTicket = { title: 'VPN not connecting', description: 'VPN fails with auth error since morning',
  category: 'Network', priority: 'High', attachments: [] };
const parse = (res) => JSON.parse(res.body);

let store;
beforeEach(() => { store = fakeStore(); });
async function seedTicket(user = custA, overrides = {}) {
  const res = await createTicket(store)(ev(user, body({ ...validTicket, ...overrides })));
  return parse(res).data.ticket;
}

describe('auth', () => {
  it('401 without JWT claims', async () => {
    const res = await listTickets(store)(ev(null));
    assert.equal(res.statusCode, 401);
  });
  it('customer cannot self-grant agent via body role', async () => {
    const t = await seedTicket(custA, { role: 'Agent', customerId: 'someone-else' });
    assert.equal(t.customerId, 'cust-a'); // identity from claims only
    const res = await updateTicket(store)(ev(custA, { pathParameters: { ticketId: t.ticketId }, ...body({ status: 'Closed' }) }));
    assert.equal(res.statusCode, 403);
  });
});
describe('create + get ticket', () => {
  it('creates ticket with CREATED activity', async () => {
    const t = await seedTicket();
    assert.equal(t.status, 'Open');
    assert.equal(store.activity.filter((a) => a.action === 'CREATED').length, 1);
  });
  it('400 on invalid input', async () => {
    const res = await createTicket(store)(ev(custA, body({ title: 'x' })));
    assert.equal(res.statusCode, 400);
  });
  it('400 on attachment owned by another user', async () => {
    const res = await createTicket(store)(ev(custA, body({ ...validTicket,
      attachments: [{ key: 'uploads/cust-b/evil.png', fileName: 'evil.png', contentType: 'image/png', size: 10 }] })));
    assert.equal(res.statusCode, 400);
  });
  it('accepts verified own attachment', async () => {
    store.objects.set('uploads/cust-a/pic.png', { size: 10, contentType: 'image/png' });
    const t = await seedTicket(custA, { attachments: [{ key: 'uploads/cust-a/pic.png', fileName: 'pic.png', contentType: 'image/png', size: 10 }] });
    const res = await getTicket(store)(ev(custA, { pathParameters: { ticketId: t.ticketId } }));
    assert.match(parse(res).data.ticket.attachments[0].downloadUrl, /sig=test/);
  });
  it('404 for missing ticket', async () => {
    const res = await getTicket(store)(ev(custA, { pathParameters: { ticketId: 'TKT-000000' } }));
    assert.equal(res.statusCode, 404);
  });
  it('cross-customer access denied (404, existence not leaked)', async () => {
    const t = await seedTicket(custA);
    const res = await getTicket(store)(ev(custB, { pathParameters: { ticketId: t.ticketId } }));
    assert.equal(res.statusCode, 404);
    const res2 = await listComments(store)(ev(custB, { pathParameters: { ticketId: t.ticketId } }));
    assert.equal(res2.statusCode, 404);
  });
});
describe('list tickets', () => {
  it('customer sees only own; agent sees all + agents list', async () => {
    await seedTicket(custA); await seedTicket(custB, { title: 'Billing question here' });
    const mine = parse(await listTickets(store)(ev(custA))).data;
    assert.equal(mine.total, 1); assert.equal(mine.agents, undefined);
    const all = parse(await listTickets(store)(ev(agent))).data;
    assert.equal(all.total, 2); assert.equal(all.agents.length, 1);
  });
  it('search, filter and pagination', async () => {
    await seedTicket(custA); await seedTicket(custA, { title: 'Printer jam issue', priority: 'Low', category: 'Hardware' });
    const q = (params) => listTickets(store)(ev(custA, { queryStringParameters: params }));
    assert.equal(parse(await q({ search: 'printer' })).data.total, 1);
    assert.equal(parse(await q({ priority: 'High' })).data.total, 1);
    assert.equal(parse(await q({ status: 'Closed' })).data.total, 0);
    const page2 = parse(await q({ page: '2', pageSize: '1' })).data;
    assert.equal(page2.tickets.length, 1); assert.equal(page2.total, 2);
    assert.equal((await q({ status: 'Bogus' })).statusCode, 400);
  });
});
describe('update ticket (agent)', () => {
  it('status + assignee update writes activity', async () => {
    const t = await seedTicket();
    const res = await updateTicket(store)(ev(agent,
      { pathParameters: { ticketId: t.ticketId }, ...body({ status: 'In Progress', assignedAgentId: 'agent-1' }) }));
    assert.equal(res.statusCode, 200);
    const actions = store.activity.map((a) => a.action);
    assert.ok(actions.includes('STATUS_CHANGED') && actions.includes('ASSIGNED'));
  });
  it('400 for non-agent assignee and invalid status', async () => {
    const t = await seedTicket();
    const r1 = await updateTicket(store)(ev(agent, { pathParameters: { ticketId: t.ticketId }, ...body({ assignedAgentId: 'cust-a' }) }));
    assert.equal(r1.statusCode, 400);
    const r2 = await updateTicket(store)(ev(agent, { pathParameters: { ticketId: t.ticketId }, ...body({ status: 'Pending' }) }));
    assert.equal(r2.statusCode, 400);
  });
});
describe('comments', () => {
  it('add + list comment flow with activity', async () => {
    const t = await seedTicket();
    const res = await addComment(store)(ev(agent, { pathParameters: { ticketId: t.ticketId }, ...body({ message: 'Looking into it' }) }));
    assert.equal(res.statusCode, 201);
    const list = parse(await listComments(store)(ev(custA, { pathParameters: { ticketId: t.ticketId } }))).data;
    assert.equal(list.comments.length, 1);
    assert.equal(list.comments[0].authorRole, 'Agent');
    assert.ok(store.activity.some((a) => a.action === 'COMMENT_ADDED'));
  });
  it('400 on empty comment', async () => {
    const t = await seedTicket();
    const res = await addComment(store)(ev(custA, { pathParameters: { ticketId: t.ticketId }, ...body({ message: '  ' }) }));
    assert.equal(res.statusCode, 400);
  });
});
describe('presigned url', () => {
  it('issues key under caller prefix', async () => {
    const res = await presignedUrl(store)(ev(custA, body({ fileName: 'shot.png', contentType: 'image/png', size: 1000 })));
    assert.equal(res.statusCode, 200);
    assert.ok(parse(res).data.key.startsWith('uploads/cust-a/'));
  });
  it('400 for bad type and oversized file', async () => {
    assert.equal((await presignedUrl(store)(ev(custA, body({ fileName: 'x.exe', contentType: 'application/x-msdownload', size: 10 })))).statusCode, 400);
    assert.equal((await presignedUrl(store)(ev(custA, body({ fileName: 'x.pdf', contentType: 'application/pdf', size: 6 * 1024 * 1024 })))).statusCode, 400);
  });
});
describe('error handling', () => {
  it('500 with generic message on store failure', async () => {
    store.listTicketsForCustomer = async () => { throw new Error('db exploded with secret detail'); };
    const res = await listTickets(store)(ev(custA));
    assert.equal(res.statusCode, 500);
    assert.ok(!res.body.includes('secret detail'));
  });
});
