export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const CATEGORIES = ['Technical Support', 'Billing', 'Account Access', 'Hardware', 'Software', 'Network', 'Other'];
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  return `${date}, ${time}`;
}
export function validateFile(file) {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Only JPG, PNG and PDF files are allowed.';
  if (file.size > MAX_FILE_SIZE) return 'File exceeds the 5 MB limit.';
  if (file.size === 0) return 'File is empty.';
  return null;
}
export function initials(name = '?') {
  return name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}
