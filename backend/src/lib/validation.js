import { badRequest } from './http.js';
export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const CATEGORIES = ['Technical Support', 'Billing', 'Account Access', 'Hardware', 'Software', 'Network', 'Other'];
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
const str = (v) => (typeof v === 'string' ? v.trim() : '');
export function validateTicketInput(body) {
  const title = str(body.title), description = str(body.description);
  if (title.length < 5 || title.length > 200) throw badRequest('Title must be 5-200 characters');
  if (description.length < 10 || description.length > 5000) throw badRequest('Description must be 10-5000 characters');
  if (!CATEGORIES.includes(body.category)) throw badRequest('Invalid category');
  if (!PRIORITIES.includes(body.priority)) throw badRequest('Priority must be Low, Medium or High');
  const attachments = body.attachments ?? [];
  if (!Array.isArray(attachments) || attachments.length > 5) throw badRequest('Maximum 5 attachments allowed');
  for (const a of attachments) {
    if (!a?.key || !a?.fileName || !ALLOWED_TYPES.includes(a.contentType) ||
        !Number.isInteger(a.size) || a.size < 1 || a.size > MAX_FILE_SIZE)
      throw badRequest('Invalid attachment metadata');
  }
  return { title, description, category: body.category, priority: body.priority, attachments };
}
export function validateComment(body) {
  const message = str(body.message);
  if (!message || message.length > 2000) throw badRequest('Comment must be 1-2000 characters');
  return message;
}
export function validatePresignedRequest(body) {
  const fileName = str(body.fileName);
  if (!fileName || fileName.length > 255) throw badRequest('fileName is required');
  if (!ALLOWED_TYPES.includes(body.contentType)) throw badRequest('Only JPG, PNG and PDF files are allowed');
  if (!Number.isInteger(body.size) || body.size < 1 || body.size > MAX_FILE_SIZE)
    throw badRequest('File size must be between 1 byte and 5 MB');
  return { fileName: fileName.replace(/[^a-zA-Z0-9._-]/g, '_'), contentType: body.contentType, size: body.size };
}
export function parseListQuery(q = {}) {
  const status = q.status || '', priority = q.priority || '';
  if (status && !STATUSES.includes(status)) throw badRequest('Invalid status filter');
  if (priority && !PRIORITIES.includes(priority)) throw badRequest('Invalid priority filter');
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(q.pageSize, 10) || 10));
  return { search: (q.search || '').toLowerCase(), status, priority,
    sort: q.sort === 'asc' ? 'asc' : 'desc', page, pageSize };
}
export function applyListQuery(rows, { search, status, priority, sort, page, pageSize }) {
  const filtered = rows.filter((t) =>
    (!status || t.status === status) && (!priority || t.priority === priority) &&
    (!search || `${t.ticketId} ${t.title} ${t.customerName}`.toLowerCase().includes(search)));
  filtered.sort((a, b) => sort === 'asc' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  return { tickets: filtered.slice((page - 1) * pageSize, page * pageSize), total: filtered.length, page, pageSize };
}
