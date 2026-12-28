import { randomUUID } from 'node:crypto';
import { notFound } from './http.js';
// Customers who guess another customer's ticket ID get 404 (existence is not leaked).
export async function getVisibleTicket(store, user, ticketId) {
  if (!ticketId) throw notFound();
  const ticket = await store.getTicket(ticketId);
  if (!ticket || (!user.isAgent && ticket.customerId !== user.id)) throw notFound();
  return ticket;
}
export async function recordActivity(store, ticketId, action, user, previousValue = null, newValue = null) {
  const now = new Date().toISOString();
  await store.putActivity({ activityId: randomUUID(), ticketId, action,
    performedBy: user.name, performedById: user.id, previousValue, newValue, createdAt: now,
    sortKey: `${now}#${randomUUID()}` });
}
export function newTicketId() {
  return `TKT-${String(Date.now()).slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;
}
