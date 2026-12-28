import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, handleError } from '../lib/http.js';
import { parseListQuery, applyListQuery } from '../lib/validation.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      const query = parseListQuery(event.queryStringParameters || {});
      let rows;
      if (!user.isAgent) rows = await store.listTicketsForCustomer(user.id); // own tickets only
      else if (query.status) rows = await store.listTicketsByStatus(query.status);
      else rows = await store.listAllTickets();
      const result = applyListQuery(rows, query);
      if (user.isAgent) {
        // Agent list rides along (7-endpoint limit) so the UI assignee dropdown works.
        try { result.agents = await store.listAgents(); }
        catch { result.agents = []; }
      }
      return ok(result);
    } catch (err) { return handleError(err, 'listTickets'); }
  };
}
export const handler = createHandler(realStore);
