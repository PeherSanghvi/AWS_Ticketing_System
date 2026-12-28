import { createRouter, createWebHistory } from 'vue-router';
import LoginView from './views/LoginView.vue';
import DashboardView from './views/DashboardView.vue';
import TicketDetailView from './views/TicketDetailView.vue';
import AuthCallbackView from './views/AuthCallbackView.vue';
import { currentUser } from './services/auth.js';
const router = createRouter({ history: createWebHistory(), routes: [
  { path: '/login', component: LoginView },
  { path: '/auth/callback', component: AuthCallbackView },
  { path: '/', component: DashboardView, meta: { requiresAuth: true } },
  { path: '/tickets/:id', component: TicketDetailView, meta: { requiresAuth: true } },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]});
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !currentUser.value) return '/login';
  if (to.path === '/login' && currentUser.value) return '/';
});
export default router;
