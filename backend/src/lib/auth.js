import { unauthorized } from './http.js';
// Identity and roles come ONLY from JWT claims validated by the API Gateway
// Cognito JWT authorizer. Anything in the request body/query is never trusted.
export function getUser(event) {
  const claims = event?.requestContext?.authorizer?.jwt?.claims;
  if (!claims?.sub) throw unauthorized();
  let groups = claims['cognito:groups'] || [];
  if (typeof groups === 'string') groups = groups.replace(/^\[|\]$/g, '').split(/[ ,]+/).filter(Boolean);
  return {
    id: claims.sub,
    email: claims.email || claims.username || '',
    name: claims.name || (claims.email ? claims.email.split('@')[0] : 'User'),
    groups,
    isAgent: groups.includes('Agent')
  };
}
