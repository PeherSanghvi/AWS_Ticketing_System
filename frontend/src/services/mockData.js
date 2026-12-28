// Realistic demo data for LOCAL MOCK MODE ONLY. Never used in AWS mode.
const now = Date.now(); const day = 86400000;
const iso = (d) => new Date(now - d * day).toISOString();
export const mockUsers = [
  { id: 'cust-1', name: 'Priya Sharma', email: 'customer@demo.local', role: 'Customer' },
  { id: 'cust-2', name: 'Amit Patel', email: 'amit@demo.local', role: 'Customer' },
  { id: 'agent-1', name: 'Rahul Verma', email: 'agent@demo.local', role: 'Agent' },
  { id: 'agent-2', name: 'Sneha Iyer', email: 'sneha@demo.local', role: 'Agent' }
];
const T = (n, title, cat, pri, status, cust, agent, created, desc) => ({
  ticketId: `TCK-${1000 + n}`, title, category: cat, priority: pri, status,
  customerId: cust.id, customerName: cust.name,
  assignedAgentId: agent ? agent.id : null, assignedAgentName: agent ? agent.name : null,
  description: desc, attachments: [], createdAt: iso(created), updatedAt: iso(Math.max(created - 1, 0))
});
const [priya, amit, rahul, sneha] = mockUsers;
export const seedTickets = [
  T(1,'Unable to login to company VPN','Network','High','Open',priya,null,0.3,'Since this morning the VPN client shows "authentication failed" even with the correct password. I have restarted the laptop twice.'),
  T(2,'Laptop screen flickering after update','Hardware','Medium','In Progress',priya,rahul,1,'After yesterday\'s Windows update the screen flickers every few seconds, especially on external monitor.'),
  T(3,'Invoice amount mismatch for March','Billing','Medium','Open',amit,null,1,'The March invoice shows a higher amount than our agreed plan. Please share the breakup.'),
  T(4,'Password reset link expired','Account Access','Low','Resolved',priya,sneha,2,'The password reset email link expired before I could use it. Please send a fresh link.'),
  T(5,'Outlook not syncing new emails','Software','High','In Progress',amit,rahul,2,'Outlook desktop stopped syncing since Monday. Webmail works fine.'),
  T(6,'Request for additional RAM upgrade','Hardware','Low','Open',priya,null,3,'My laptop slows down while running Docker and the IDE together. Requesting a RAM upgrade to 16 GB.'),
  T(7,'Printer on 3rd floor not responding','Technical Support','Medium','Closed',amit,sneha,4,'The shared printer near the pantry is not responding to print jobs from any system.'),
  T(8,'Access request for staging environment','Account Access','Medium','In Progress',priya,rahul,5,'I need read access to the staging environment to verify the latest deployment.'),
  T(9,'Slow Wi-Fi in conference room B','Network','Low','Open',amit,null,5,'Wi-Fi speed drops drastically during video calls in conference room B.'),
  T(10,'Excel crashes when opening large file','Software','Medium','Resolved',priya,sneha,6,'Excel crashes whenever I open the quarterly report file (about 40 MB).'),
  T(11,'Refund status for cancelled subscription','Billing','High','Open',amit,null,7,'It has been 10 days since cancellation but the refund has not reflected in my account.'),
  T(12,'Keyboard keys not working','Hardware','Medium','Closed',priya,rahul,8,'The spacebar and enter key of my external keyboard stopped working.'),
  T(13,'Two-factor authentication setup help','Account Access','Low','Resolved',amit,sneha,9,'Need help setting up authenticator app for two-factor authentication.'),
  T(14,'Application throws 500 error on submit','Technical Support','High','In Progress',priya,rahul,10,'The internal portal throws a 500 error whenever I submit the leave request form.')
];
export const seedComments = [
  { commentId: 'c-1', ticketId: 'TCK-1002', authorId: 'agent-1', authorName: 'Rahul Verma', authorRole: 'Agent', message: 'Thanks for reporting. Please try updating the display driver and let me know if the flicker continues.', createdAt: iso(0.8) },
  { commentId: 'c-2', ticketId: 'TCK-1002', authorId: 'cust-1', authorName: 'Priya Sharma', authorRole: 'Customer', message: 'Driver updated, flicker reduced but still happens on the external monitor.', createdAt: iso(0.5) },
  { commentId: 'c-3', ticketId: 'TCK-1001', authorId: 'cust-1', authorName: 'Priya Sharma', authorRole: 'Customer', message: 'This is blocking my work today, please prioritise.', createdAt: iso(0.2) }
];
export function seedActivity(tickets) {
  return tickets.map((t, i) => ({
    activityId: `a-${i + 1}`, ticketId: t.ticketId, action: 'CREATED',
    performedBy: t.customerName, previousValue: null, newValue: t.status, createdAt: t.createdAt
  }));
}
