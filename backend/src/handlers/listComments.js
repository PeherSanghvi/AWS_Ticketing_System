import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, handleError } from '../lib/http.js';
import { getVisibleTicket } from '../lib/tickets.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      const ticket = await getVisibleTicket(store, user, event.pathParameters?.ticketId);
      const comments = (await store.listComments(ticket.ticketId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return ok({ comments });
    } catch (err) { return handleError(err, 'listComments'); }
  };
}
export const handler = createHandler(realStore);
