import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, parseBody, handleError, badRequest, log } from '../lib/http.js';
import { validateTicketInput, MAX_FILE_SIZE } from '../lib/validation.js';
import { recordActivity, newTicketId } from '../lib/tickets.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      const input = validateTicketInput(parseBody(event));
      // Attachments must have been uploaded by THIS user and really exist in S3
      // with the declared size/type (frontend validation is never trusted alone).
      for (const a of input.attachments) {
        if (!a.key.startsWith(`uploads/${user.id}/`)) throw badRequest('Invalid attachment');
        const head = await store.headObject(a.key);
        if (!head || head.size !== a.size || head.size > MAX_FILE_SIZE || head.contentType !== a.contentType)
          throw badRequest('Attachment not found or does not match uploaded file');
      }
      let ticketId = newTicketId();
      while (await store.getTicket(ticketId)) ticketId = newTicketId();
      const now = new Date().toISOString();
      const ticket = { ticketId, ...input, status: 'Open',
        customerId: user.id, customerName: user.name, // from claims, never from body
        assignedAgentId: null, assignedAgentName: null, createdAt: now, updatedAt: now };
      await store.putTicket(ticket);
      await recordActivity(store, ticketId, 'CREATED', user, null, 'Open');
      log('ticket.created', { userId: user.id, ticketId });
      return ok({ ticket }, 201);
    } catch (err) { return handleError(err, 'createTicket'); }
  };
}
export const handler = createHandler(realStore);
