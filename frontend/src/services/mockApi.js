// LOCAL MOCK MODE ONLY — in-memory implementation of the same API contract.
// This module is never used when VITE_APP_MODE=aws, and AWS mode never falls
// back to it on failure.
import { seedTickets, seedComments, seedActivity, mockUsers } from './mockData.js';
import { currentUser } from './auth.js';

let tickets = structuredClone(seedTickets);
let comments = structuredClone(seedComments);
let activity = seedActivity(tickets);
let seq = 1015;
const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const agents = () => mockUsers.filter((u) => u.role === 'Agent').map((u) => ({ id: u.id, name: u.name, email: u.email }));
function scoped() {
  const u = currentUser.value;
  if (!u) throw new Error('Not signed in');
  return u.role === 'Agent' ? tickets : tickets.filter((t) => t.customerId === u.id);
}
function findVisible(id) {
  const t = scoped().find((x) => x.ticketId === id);
  if (!t) { const e = new Error('Ticket not found'); e.status = 404; throw e; }
  return t;
}
function log(ticketId, action, prev, next) {
  activity.push({ activityId: `a-${Date.now()}-${Math.random()}`, ticketId, action,
    performedBy: currentUser.value.name, previousValue: prev, newValue: next, createdAt: new Date().toISOString() });
}
export const mockApi = {
  async listTickets({ search = '', status = '', priority = '', sort = 'desc', page = 1, pageSize = 8 } = {}) {
    await delay();
    let rows = scoped().filter((t) =>
      (!status || t.status === status) && (!priority || t.priority === priority) &&
      (!search || `${t.ticketId} ${t.title} ${t.customerName}`.toLowerCase().includes(search.toLowerCase())));
    rows.sort((a, b) => sort === 'asc' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
    const total = rows.length;
    rows = rows.slice((page - 1) * pageSize, page * pageSize);
    return { tickets: structuredClone(rows), total, page, pageSize,
      ...(currentUser.value.role === 'Agent' ? { agents: agents() } : {}) };
  },
  async getTicket(id) {
    await delay();
    const ticket = findVisible(id);
    return { ticket: structuredClone(ticket),
      activity: structuredClone(activity.filter((a) => a.ticketId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))),
      ...(currentUser.value.role === 'Agent' ? { agents: agents() } : {}) };
  },
  async createTicket(payload) {
    await delay(500);
    const u = currentUser.value;
    const ticket = { ticketId: `TCK-${seq++}`, ...payload, status: 'Open',
      customerId: u.id, customerName: u.name, assignedAgentId: null, assignedAgentName: null,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    tickets.unshift(ticket); log(ticket.ticketId, 'CREATED', null, 'Open');
    return { ticket: structuredClone(ticket) };
  },
  async updateTicket(id, { status, assignedAgentId }) {
    await delay();
    if (currentUser.value.role !== 'Agent') { const e = new Error('Only agents can update tickets'); e.status = 403; throw e; }
    const t = findVisible(id);
    if (status && status !== t.status) { log(id, 'STATUS_CHANGED', t.status, status); t.status = status; }
    if (assignedAgentId !== undefined && assignedAgentId !== t.assignedAgentId) {
      const a = agents().find((x) => x.id === assignedAgentId);
      log(id, 'ASSIGNED', t.assignedAgentName, a ? a.name : null);
      t.assignedAgentId = assignedAgentId || null; t.assignedAgentName = a ? a.name : null;
    }
    t.updatedAt = new Date().toISOString();
    return { ticket: structuredClone(t) };
  },
  async listComments(id) {
    await delay(200); findVisible(id);
    return { comments: structuredClone(comments.filter((c) => c.ticketId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))) };
  },
  async addComment(id, message) {
    await delay(300); findVisible(id);
    const u = currentUser.value;
    const comment = { commentId: `c-${Date.now()}`, ticketId: id, authorId: u.id, authorName: u.name,
      authorRole: u.role, message, createdAt: new Date().toISOString() };
    comments.push(comment); log(id, 'COMMENT_ADDED', null, null);
    return { comment: structuredClone(comment) };
  },
  async uploadFile(file, onProgress) {
    // Simulated upload with progress; returns attachment metadata + data URL preview.
    for (let p = 0; p <= 100; p += 20) { onProgress?.(p); await delay(90); }
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
    return { key: `mock/${currentUser.value.id}/${Date.now()}-${file.name}`, fileName: file.name,
      contentType: file.type, size: file.size, downloadUrl: url };
  }
};
