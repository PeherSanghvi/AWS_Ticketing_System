<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { Search, Plus, ChevronDown, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight, Filter, ArrowUpDown, Flag, Inbox } from 'lucide-vue-next';
import AppLayout from '../components/AppLayout.vue';
import Badges from '../components/Badges.vue';
import CreateTicketModal from '../components/CreateTicketModal.vue';
import { api } from '../services/api.js';
import { currentUser } from '../services/auth.js';
import { STATUSES, PRIORITIES, formatDateTime, initials } from '../utils/format.js';
import { toast } from '../services/toast.js';
const tickets = ref([]); const total = ref(0); const loading = ref(true); const error = ref('');
const search = ref(''); const status = ref(''); const priority = ref(''); const sort = ref('desc');
const page = ref(1); const pageSize = 10; const showFilters = ref(false); const showCreate = ref(false);
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));
const heading = computed(() => currentUser.value?.role === 'Agent' ? 'All Tickets' : 'My Tickets');
const flagCls = { High: 'text-red-500 fill-red-500', Medium: 'text-orange-500 fill-orange-500', Low: 'text-blue-500 fill-blue-500' };
let timer;
async function load() {
  loading.value = true; error.value = '';
  try {
    const data = await api.listTickets({ search: search.value, status: status.value, priority: priority.value,
      sort: sort.value, page: page.value, pageSize });
    tickets.value = data.tickets; total.value = data.total;
  } catch (e) { error.value = e.message || 'Failed to load tickets'; }
  finally { loading.value = false; }
}
watch([status, priority, sort], () => { page.value = 1; load(); });
watch(search, () => { clearTimeout(timer); timer = setTimeout(() => { page.value = 1; load(); }, 350); });
function go(p) { page.value = Math.min(Math.max(1, p), totalPages.value); load(); }
onMounted(load);
</script>
<template>
  <AppLayout>
    <div class="flex flex-wrap items-center gap-3">
      <h1 class="flex items-center gap-1.5 text-2xl font-bold text-slate-900">{{ heading }} ({{ total }})
        <ChevronDown class="h-5 w-5 text-slate-400" /></h1>
      <button class="btn-primary ml-auto" @click="showCreate = true"><Plus class="h-4 w-4" /> Create New Ticket</button>
    </div>
    <div class="mt-5 flex flex-wrap items-center gap-2.5">
      <div class="relative min-w-[220px] flex-1 sm:max-w-xs">
        <Search class="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input id="ticket-search" v-model="search" class="input bg-slate-50 py-2.5 !pl-10" placeholder="Search Tickets" aria-label="Search tickets" />
      </div>
      <label class="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600">
        <ArrowUpDown class="h-4 w-4" /> Date Created
        <select v-model="sort" class="bg-transparent font-semibold text-slate-800 focus:outline-none" aria-label="Sort by date created">
          <option value="desc">Newest first</option><option value="asc">Oldest first</option>
        </select></label>
      <button :class="['flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium', showFilters ? 'border-primary bg-blue-50 text-primary' : 'border-slate-200 bg-white text-slate-600']"
        :aria-expanded="showFilters" @click="showFilters = !showFilters"><Filter class="h-4 w-4" /> Filter</button>
      <div class="ml-auto flex items-center gap-1 text-sm text-slate-500" aria-label="Pagination">
        <button class="rounded p-1.5 hover:bg-slate-100 disabled:opacity-40" :disabled="page === 1" aria-label="First page" @click="go(1)"><ChevronsLeft class="h-4 w-4" /></button>
        <button class="rounded p-1.5 hover:bg-slate-100 disabled:opacity-40" :disabled="page === 1" aria-label="Previous page" @click="go(page - 1)"><ChevronLeft class="h-4 w-4" /></button>
        <span class="px-1.5 font-medium">{{ page }}/{{ totalPages }}</span>
        <button class="rounded p-1.5 hover:bg-slate-100 disabled:opacity-40" :disabled="page === totalPages" aria-label="Next page" @click="go(page + 1)"><ChevronRight class="h-4 w-4" /></button>
        <button class="rounded p-1.5 hover:bg-slate-100 disabled:opacity-40" :disabled="page === totalPages" aria-label="Last page" @click="go(totalPages)"><ChevronsRight class="h-4 w-4" /></button>
      </div>
    </div>
    <div v-if="showFilters" class="mt-3 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
      <label class="text-sm font-medium text-slate-600">Status
        <select v-model="status" class="input ml-2 w-auto py-2" aria-label="Filter by status">
          <option value="">All statuses</option><option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option></select></label>
      <label class="text-sm font-medium text-slate-600">Priority
        <select v-model="priority" class="input ml-2 w-auto py-2" aria-label="Filter by priority">
          <option value="">All priorities</option><option v-for="p in PRIORITIES" :key="p" :value="p">{{ p }}</option></select></label>
      <button v-if="status || priority" class="text-sm font-semibold text-primary hover:underline"
        @click="status = ''; priority = ''">Clear filters</button>
    </div>
    <div class="card mt-4 overflow-x-auto">
      <table class="w-full min-w-[900px] text-left text-sm">
        <thead><tr class="bg-blue-50 text-[13px] font-semibold text-primary">
          <th class="px-4 py-3.5">Ticket ID</th><th class="px-4 py-3.5">Title</th><th class="px-4 py-3.5">Customer Name</th>
          <th class="px-4 py-3.5">Priority</th><th class="px-4 py-3.5">Status</th><th class="px-4 py-3.5">Assigned To</th>
          <th class="px-4 py-3.5">Created At</th></tr></thead>
        <tbody v-if="loading">
          <tr v-for="i in 6" :key="i" class="border-t border-slate-100">
            <td v-for="j in 7" :key="j" class="px-4 py-4"><div class="h-4 animate-pulse rounded bg-slate-100"></div></td></tr>
        </tbody>
        <tbody v-else-if="tickets.length">
          <tr v-for="t in tickets" :key="t.ticketId" class="border-t border-slate-100 hover:bg-blue-50/40">
            <td class="px-4 py-3.5"><RouterLink :to="`/tickets/${t.ticketId}`" class="font-semibold text-primary hover:underline">{{ t.ticketId }}</RouterLink></td>
            <td class="max-w-[320px] truncate px-4 py-3.5 font-medium text-slate-800" :title="t.title">{{ t.title }}</td>
            <td class="px-4 py-3.5"><span class="flex items-center gap-2.5">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-primary">{{ initials(t.customerName) }}</span>{{ t.customerName }}</span></td>
            <td class="px-4 py-3.5"><span class="flex items-center gap-1.5"><Flag :class="['h-4 w-4', flagCls[t.priority]]" />{{ t.priority }}</span></td>
            <td class="px-4 py-3.5"><Badges :status="t.status" /></td>
            <td class="px-4 py-3.5"><span v-if="t.assignedAgentName" class="flex items-center gap-2.5">
              <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pink-100 text-xs font-bold text-pink-600">{{ initials(t.assignedAgentName) }}</span>{{ t.assignedAgentName }}</span>
              <span v-else class="text-slate-400">Unassigned</span></td>
            <td class="whitespace-nowrap px-4 py-3.5 text-slate-600">{{ formatDateTime(t.createdAt) }}</td>
          </tr>
        </tbody>
      </table>
      <div v-if="!loading && error" class="p-10 text-center" role="alert">
        <p class="font-semibold text-red-600">{{ error }}</p>
        <button class="btn-secondary mt-4" @click="load">Try again</button></div>
      <div v-else-if="!loading && !tickets.length" class="p-12 text-center">
        <Inbox class="mx-auto h-12 w-12 text-slate-300" />
        <p class="mt-3 font-semibold text-slate-700">No tickets found</p>
        <p class="mt-1 text-sm text-slate-400">Try adjusting your search or filters, or create a new ticket.</p></div>
    </div>
    <CreateTicketModal v-if="showCreate" @close="showCreate = false" @created="page = 1; load()" />
  </AppLayout>
</template>
