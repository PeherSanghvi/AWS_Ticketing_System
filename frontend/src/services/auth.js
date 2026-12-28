import { ref } from 'vue';
import { config, isMock } from './config.js';
import { mockUsers } from './mockData.js';

export const currentUser = ref(null);
let userManager = null;

async function getUserManager() {
  if (userManager) return userManager;
  const { UserManager, WebStorageStateStore } = await import('oidc-client-ts');
  userManager = new UserManager({
    authority: `https://cognito-idp.${config.region}.amazonaws.com/${config.userPoolId}`,
    client_id: config.clientId,
    redirect_uri: config.loginCallbackUrl,
    post_logout_redirect_uri: config.logoutCallbackUrl,
    response_type: 'code', // authorization code flow; oidc-client-ts adds PKCE
    scope: 'openid email profile',
    userStore: new WebStorageStateStore({ store: window.localStorage })
  });
  return userManager;
}
function userFromProfile(profile) {
  const groups = profile['cognito:groups'] || [];
  return { id: profile.sub, name: profile.name || profile.email, email: profile.email,
    role: groups.includes('Agent') ? 'Agent' : 'Customer' }; // role ONLY from Cognito groups
}
export async function initAuth() {
  if (isMock) {
    const saved = localStorage.getItem('mock-session');
    if (saved) currentUser.value = JSON.parse(saved);
    return;
  }
  const um = await getUserManager();
  const user = await um.getUser();
  if (user && !user.expired) currentUser.value = userFromProfile(user.profile);
}
export async function getAccessToken() {
  if (isMock) return 'mock-token';
  const um = await getUserManager();
  const user = await um.getUser();
  return user && !user.expired ? user.id_token : null; // ID token carries email/name/cognito:groups claims
}
// Mock login: demo users only, clearly labelled in the UI. Any password accepted.
export function mockLogin(email) {
  const user = mockUsers.find((u) => u.email === email.trim().toLowerCase());
  if (!user) throw new Error('Demo user not found. Use customer@demo.local or agent@demo.local.');
  currentUser.value = { id: user.id, name: user.name, email: user.email, role: user.role };
  localStorage.setItem('mock-session', JSON.stringify(currentUser.value));
  return currentUser.value;
}
// AWS mode: the portal tab NEVER grants a role — it only chooses which
// Hosted UI page to open. Real credentials are entered on Cognito Hosted UI.
export async function hostedUiRedirect(page = 'login', extra = {}) {
  if (page === 'login') { const um = await getUserManager(); return um.signinRedirect({ extraQueryParams: extra }); }
  const params = new URLSearchParams({ client_id: config.clientId, response_type: 'code',
    scope: 'openid email profile', redirect_uri: config.loginCallbackUrl });
  window.location.href = `https://${config.cognitoDomain}/${page}?${params}`;
}
export async function handleCallback() {
  const um = await getUserManager();
  const user = await um.signinRedirectCallback();
  currentUser.value = userFromProfile(user.profile);
  return currentUser.value;
}
export async function logout() {
  if (isMock) { currentUser.value = null; localStorage.removeItem('mock-session'); return; }
  const um = await getUserManager();
  currentUser.value = null;
  await um.signoutRedirect();
}
