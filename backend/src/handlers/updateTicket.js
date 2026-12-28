import { store as realStore } from '../lib/store.js';
import { getUser } from '../lib/auth.js';
import { ok, parseBody, handleError, badRequest, forbidden, log } from '../lib/http.js';
import { STATUSES } from '../lib/validation.js';
import { getVisibleTicket, recordActivity } from '../lib/tickets.js';

export function createHandler(store) {
  return async (event) => {
    try {
      const user = getUser(event);
      if (!user.isAgent) throw forbidden('Only agents can update ticket status and assignment');
      const ticket = await getVisibleTicket(store, user, event.pathParameters?.ticketId);
      const body = parseBody(event);
      const hasStatus = body.status !== undefined;
      const hasAssignee = body.assignedAgentId !== undefined;
      if (!hasStatus && !hasAssignee) throw badRequest('Provide status and/or assignedAgentId');
      if (hasStatus && !STATUSES.includes(body.status)) throw badRequest('Invalid status');
      let agent = null;
      if (hasAssignee && body.assignedAgentId !== null) {
        // Assignee must be a real member of the Cognito Agent group.
        agent = (await store.listAgents()).find((a) => a.id === body.assignedAgentId);
        if (!agent) throw badRequest('Assignee is not an authorized agent');
      }
      if (hasStatus && body.status !== ticket.status) {
        await recordActivity(store, ticket.ticketId, 'STATUS_CHANGED', user, ticket.status, body.status);
        ticket.status = body.status;
      }
      if (hasAssignee && (body.assignedAgentId || null) !== ticket.assignedAgentId) {
        await recordActivity(store, ticket.ticketId, 'ASSIGNED', user, ticket.assignedAgentName, agent?.name || null);
        ticket.assignedAgentId = body.assignedAgentId || null;
        ticket.assignedAgentName = agent?.name || null;
      }
      ticket.updatedAt = new Date().toISOString();
      await store.putTicket(ticket);
      log('ticket.updated', { userId: user.id, ticketId: ticket.ticketId });
      return ok({ ticket });
    } catch (err) { return handleError(err, 'updateTicket'); }
  };
}
export const handler = createHandler(realStore);
