import { randomUUID } from 'node:crypto';
import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, parseBody, handleError } from '../lib/http.js';
import { validateComment } from '../lib/validation.js';
import { getVisibleTicket, recordActivity } from '../lib/tickets.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      const ticket = await getVisibleTicket(store, user, event.pathParameters?.ticketId);
      const message = validateComment(parseBody(event));
      const now = new Date().toISOString();
      const comment = { commentId: randomUUID(), ticketId: ticket.ticketId,
        authorId: user.id, authorName: user.name, authorRole: user.isAgent ? 'Agent' : 'Customer',
        message, createdAt: now, sortKey: `${now}#${randomUUID()}` };
      await store.putComment(comment);
      await recordActivity(store, ticket.ticketId, 'COMMENT_ADDED', user);
      return ok({ comment }, 201);
    } catch (err) { return handleError(err, 'addComment'); }
  };
}
export const handler = createHandler(realStore);
