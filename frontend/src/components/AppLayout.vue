<script setup>
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { MessagesSquare, Home, Ticket, LogOut, Search, Bell, CheckCircle2, ChevronDown, LayoutGrid } from 'lucide-vue-next';
import { currentUser, logout } from '../services/auth.js';
import { initials } from '../utils/format.js';
import { isMock } from '../services/config.js';
const router = useRouter(); const route = useRoute();
const isDetail = computed(() => route.path.startsWith('/tickets/'));
async function doLogout() { await logout(); router.push('/login'); }
function focusSearch() { document.getElementById('ticket-search')?.focus(); }
</script>
<template>
  <div class="min-h-screen bg-[#E9EBEF] p-0 sm:p-4">
    <div class="mx-auto max-w-[1440px] overflow-hidden bg-white shadow-card sm:rounded-2xl">
      <header class="flex h-16 items-center gap-3 bg-primary px-4 text-white sm:px-5">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20"><MessagesSquare class="h-5 w-5" /></span>
        <span class="text-lg font-bold">ServiceDesk</span>
        <span class="rounded-md bg-white/25 px-2 py-0.5 text-[11px] font-bold">{{ isMock ? 'DEMO' : 'AWS' }}</span>
        <div class="ml-auto flex items-center gap-2 sm:gap-3">
          <button aria-label="Search tickets" class="rounded-lg p-2 hover:bg-white/15" @click="focusSearch"><Search class="h-5 w-5" /></button>
          <span class="relative rounded-lg p-2" aria-hidden="true"><Bell class="h-5 w-5" />
            <span class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-400"></span></span>
          <span class="hidden items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-sm font-semibold sm:flex">
            <CheckCircle2 class="h-4 w-4" /> Online <ChevronDown class="h-4 w-4" /></span>
          <div class="hidden text-right leading-tight md:block">
            <p class="text-sm font-semibold">{{ currentUser?.name }}</p>
            <p class="text-xs text-blue-100">{{ currentUser?.email }}</p>
          </div>
          <span class="flex h-10 w-10 items-center justify-center rounded-full bg-white font-bold text-primary">{{ initials(currentUser?.name) }}</span>
          <button class="flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-sm font-semibold hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/60" @click="doLogout">
            <LogOut class="h-4 w-4" /><span class="hidden sm:inline">Logout</span></button>
        </div>
      </header>
      <div class="flex">
        <!-- Narrow icon sidebar (dashboard reference); wider labelled sidebar on detail (details reference) -->
        <aside v-if="!isDetail" class="hidden w-[84px] shrink-0 border-r border-slate-100 py-4 sm:block" aria-label="Main">
          <nav class="space-y-2 px-2">
            <RouterLink to="/" class="flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] font-medium text-slate-500 hover:bg-slate-50">
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100"><Home class="h-5 w-5" /></span>Home</RouterLink>
            <RouterLink to="/" class="flex flex-col items-center gap-1 rounded-xl bg-blue-50 py-2.5 text-[11px] font-semibold text-primary">
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white"><Ticket class="h-5 w-5" /></span>Tickets</RouterLink>
          </nav>
        </aside>
        <aside v-else class="hidden w-56 shrink-0 border-r border-slate-100 p-3 md:block" aria-label="Main">
          <p class="px-2 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Main</p>
          <nav class="space-y-1">
            <RouterLink to="/" class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
              <LayoutGrid class="h-5 w-5 text-slate-400" /> Dashboard</RouterLink>
            <RouterLink to="/" class="flex items-center gap-3 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white">
              <Ticket class="h-5 w-5" /> Tickets <span class="ml-auto h-2 w-2 rounded-full bg-white"></span></RouterLink>
          </nav>
        </aside>
        <main class="min-w-0 flex-1 bg-[#FAFBFC] p-4 sm:p-6"><slot /></main>
      </div>
    </div>
  </div>
</template>
