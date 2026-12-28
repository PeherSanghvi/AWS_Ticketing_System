export class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
export const badRequest = (m) => new HttpError(400, 'VALIDATION_ERROR', m);
export const unauthorized = (m = 'Authentication required') => new HttpError(401, 'UNAUTHORIZED', m);
export const forbidden = (m = 'You do not have permission to perform this action') => new HttpError(403, 'FORBIDDEN', m);
export const notFound = (m = 'Ticket not found') => new HttpError(404, 'NOT_FOUND', m);

function respond(status, payload) {
  return { statusCode: status,
    headers: { 'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Headers': 'Authorization,Content-Type',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS' },
    body: JSON.stringify(payload) };
}
export const ok = (data, status = 200) => respond(status, { data });
export function handleError(err, context = '') {
  if (err instanceof HttpError) return respond(err.status, { error: { code: err.code, message: err.message } });
  // Structured CloudWatch log; never log secrets, tokens or request bodies.
  console.error(JSON.stringify({ level: 'error', context, message: err?.message || 'Unknown error' }));
  return respond(500, { error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
}
export function parseBody(event) {
  if (!event.body) return {};
  try { return JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body); }
  catch { throw badRequest('Request body must be valid JSON'); }
}
export const log = (event, fields = {}) =>
  console.log(JSON.stringify({ level: 'info', event, ...fields }));
