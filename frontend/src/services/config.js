export const config = {
  mode: import.meta.env.VITE_APP_MODE || 'mock',
  region: import.meta.env.VITE_AWS_REGION || 'ap-south-1',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, ''),
  userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || '',
  clientId: import.meta.env.VITE_COGNITO_CLIENT_ID || '',
  cognitoDomain: import.meta.env.VITE_COGNITO_DOMAIN || '',
  loginCallbackUrl: import.meta.env.VITE_LOGIN_CALLBACK_URL || `${window.location.origin}/auth/callback`,
  googleFederation: import.meta.env.VITE_GOOGLE_FEDERATION === 'true',
  logoutCallbackUrl: import.meta.env.VITE_LOGOUT_CALLBACK_URL || `${window.location.origin}/login`
};
export const isMock = config.mode !== 'aws';
