<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { Eye, EyeOff, LifeBuoy, Ticket, MessageCircleHeart, Smile } from 'lucide-vue-next';
import { isMock, config } from '../services/config.js';
import { mockLogin, hostedUiRedirect } from '../services/auth.js';
import { toast } from '../services/toast.js';
const router = useRouter();
const portal = ref('Customer');
const email = ref('customer@demo.local');
const password = ref('');
const showPassword = ref(false);
const error = ref('');
function selectPortal(p) {
  portal.value = p; // tab choice never grants a role; role comes from Cognito groups / mock user
  if (isMock) email.value = p === 'Agent' ? 'agent@demo.local' : 'customer@demo.local';
}
async function login() {
  error.value = '';
  if (!isMock) { await hostedUiRedirect('login'); return; } // real credentials entered on Cognito Hosted UI only
  try { mockLogin(email.value); toast('Welcome back (demo mode)'); router.push('/'); }
  catch (e) { error.value = e.message; }
}
async function forgot() {
  if (!isMock) return hostedUiRedirect('forgotPassword');
  toast('Demo mode: password reset is handled by Cognito Hosted UI in AWS mode.');
}
async function createAccount() {
  if (!isMock) return hostedUiRedirect('signup');
  toast('Demo mode: use customer@demo.local or agent@demo.local. Real sign-up uses Cognito Hosted UI.');
}
async function google() {
  if (!isMock) return hostedUiRedirect('login', { identity_provider: 'Google' });
  toast('Google federation is not configured in demo mode.');
}
</script>
<template>
  <div class="relative min-h-screen overflow-hidden bg-white px-4 py-10">
    <!-- Decorative pale-blue tiles (reference image 1), hidden on small screens -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0 hidden lg:block">
      <div class="absolute left-[7%] top-[8%] flex h-28 w-28 -rotate-12 items-center justify-center rounded-3xl bg-[#CFE3F2] text-2xl text-slate-700">^ ^<span class="sr-only"></span></div>
      <div class="absolute left-[22%] top-[30%] flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-white shadow-lg"><LifeBuoy class="h-9 w-9" /></div>
      <div class="absolute bottom-[16%] left-[14%] flex h-28 w-28 rotate-45 items-center justify-center rounded-3xl bg-[#CFE3F2]"><Smile class="h-10 w-10 -rotate-45 text-slate-700" /></div>
      <div class="absolute right-[10%] top-[14%] flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-white shadow-lg"><MessageCircleHeart class="h-9 w-9" /></div>
      <div class="absolute right-[5%] top-[24%] flex h-28 w-28 rotate-12 items-center justify-center rounded-3xl bg-[#CFE3F2] text-3xl text-slate-700">:3</div>
      <div class="absolute bottom-[10%] right-[16%] flex h-16 w-16 -rotate-6 items-center justify-center rounded-2xl bg-blue-50 text-primary"><Ticket class="h-7 w-7" /></div>
    </div>
    <main class="relative mx-auto w-full max-w-[460px] pt-6 sm:pt-14">
      <div class="flex border-b border-slate-200" role="tablist" aria-label="Portal">
        <button v-for="p in ['Customer', 'Agent']" :key="p" role="tab" :aria-selected="portal === p"
          :class="['flex-1 pb-3 text-center text-lg', portal === p ? 'border-b-2 border-primary font-medium text-primary' : 'text-slate-400 hover:text-slate-600']"
          @click="selectPortal(p)">{{ p }} Portal</button>
      </div>
      <h1 class="mt-10 text-center text-[32px] font-bold text-slate-900">Login to Portal</h1>
      <p v-if="isMock" class="mx-auto mt-3 w-fit rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
        Demo mode — use customer@demo.local or agent@demo.local, any password</p>
      <p v-else class="mt-3 text-center text-sm text-slate-500">You will be redirected to the secure Cognito sign-in page.</p>
      <form class="mt-8 space-y-5" @submit.prevent="login">
        <div>
          <label class="label" for="email">Email address</label>
          <input id="email" v-model="email" type="email" autocomplete="email" class="input py-3.5" placeholder="email@example.com" />
        </div>
        <div>
          <div class="mb-1.5 flex items-center justify-between">
            <label class="text-sm font-semibold text-slate-700" for="password">Password</label>
            <button type="button" class="text-sm font-medium text-primary hover:underline" @click="forgot">Forgot?</button>
          </div>
          <div class="relative">
            <input id="password" v-model="password" :type="showPassword ? 'text' : 'password'" autocomplete="current-password"
              class="input py-3.5 pr-11" :placeholder="isMock ? 'Any password (demo)' : 'Continue on secure sign-in'" />
            <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
              <EyeOff v-if="showPassword" class="h-5 w-5" /><Eye v-else class="h-5 w-5" /></button>
          </div>
        </div>
        <p v-if="error" class="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700" role="alert">{{ error }}</p>
        <button type="submit" class="w-full rounded-lg bg-gradient-to-r from-[#0B7BD4] to-primaryDark py-3.5 text-base font-semibold text-white shadow hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-primary/50">
          Login</button>
      </form>
      <template v-if="config.googleFederation">
        <div class="my-6 flex items-center gap-4 text-sm text-slate-400">
          <span class="h-px flex-1 bg-slate-200"></span>or<span class="h-px flex-1 bg-slate-200"></span></div>
        <button class="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 py-3.5 font-medium text-slate-700 hover:bg-slate-50" @click="google">
          <span class="text-lg font-bold text-primary">G</span> Continue with Google</button>
      </template>
      <p class="mt-8 text-center text-[15px] text-slate-600">Don't have an account?
        <button class="font-medium text-primary hover:underline" @click="createAccount">Create an account</button></p>
    </main>
  </div>
</template>
