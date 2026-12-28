// AWS MODE ONLY — real API Gateway + Cognito JWT. Never falls back to mock data.
import { config } from './config.js';
import { getAccessToken } from './auth.js';
async function request(path, options = {}) {
  const token = await getAccessToken();
  if (!token) throw new Error('Session expired. Please sign in again.');
  let res;
  try {
    res = await fetch(`${config.apiBaseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) }
    });
  } catch { throw new Error('Could not reach the server. Check your connection and try again.'); }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(body?.error?.message || `Request failed (${res.status})`); e.status = res.status; throw e; }
  return body.data;
}
export const awsApi = {
  listTickets({ search = '', status = '', priority = '', sort = 'desc', page = 1, pageSize = 8 } = {}) {
    const q = new URLSearchParams({ search, status, priority, sort, page, pageSize });
    return request(`/tickets?${q}`);
  },
  getTicket: (id) => request(`/tickets/${encodeURIComponent(id)}`),
  createTicket: (payload) => request('/tickets', { method: 'POST', body: JSON.stringify(payload) }),
  updateTicket: (id, payload) => request(`/tickets/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  listComments: (id) => request(`/tickets/${encodeURIComponent(id)}/comments`),
  addComment: (id, message) => request(`/tickets/${encodeURIComponent(id)}/comments`, { method: 'POST', body: JSON.stringify({ message }) }),
  async uploadFile(file, onProgress) {
    const { url, fields, key } = await request('/tickets/presigned-url', {
      method: 'POST', body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size })
    });
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => form.append(k, v));
    form.append('file', file);
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('Upload to S3 failed.')));
      xhr.onerror = () => reject(new Error('Upload to S3 failed.'));
      xhr.send(form);
    });
    return { key, fileName: file.name, contentType: file.type, size: file.size };
  }
};
