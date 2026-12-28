import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, handleError } from '../lib/http.js';
import { getVisibleTicket } from '../lib/tickets.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      const ticket = await getVisibleTicket(store, user, event.pathParameters?.ticketId);
      const activity = (await store.listActivity(ticket.ticketId))
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      // Short-lived download URLs issued only after the ownership check above.
      const attachments = await Promise.all((ticket.attachments || []).map(async (a) => ({
        ...a, downloadUrl: await store.presignedGet(a.key, a.fileName) })));
      const data = { ticket: { ...ticket, attachments }, activity };
      if (user.isAgent) { try { data.agents = await store.listAgents(); } catch { data.agents = []; } }
      return ok(data);
    } catch (err) { return handleError(err, 'getTicket'); }
  };
}
export const handler = createHandler(realStore);
