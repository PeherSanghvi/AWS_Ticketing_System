import { isMock } from './config.js';
import { mockApi } from './mockApi.js';
import { awsApi } from './awsApi.js';
// Explicit mode separation: mock mode uses mockApi; AWS mode uses awsApi only
// and surfaces errors instead of silently falling back to mock data.
export const api = isMock ? mockApi : awsApi;
