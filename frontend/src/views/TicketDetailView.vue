<script setup>
import { ref, computed, onMounted, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { ChevronRight, Ticket, Copy, CalendarDays, Pencil, MessageCircle, FileText, Download, Send, Home } from 'lucide-vue-next';
import AppLayout from '../components/AppLayout.vue';
import Badges from '../components/Badges.vue';
import { api } from '../services/api.js';
import { currentUser } from '../services/auth.js';
import { STATUSES, formatDate, formatDateTime, initials } from '../utils/format.js';
import { toast } from '../services/toast.js';
const route = useRoute();
const ticket = ref(null); const activity = ref([]); const comments = ref([]); const agents = ref([]);
const loading = ref(true); const error = ref(''); const editing = ref(false); const saving = ref(false);
const editStatus = ref(''); const editAgent = ref(''); const message = ref(''); const sending = ref(false);
const commentBox = ref(null);
const isAgent = computed(() => currentUser.value?.role === 'Agent');
const timeline = computed(() => {
  const events = activity.value.filter((a) => a.action !== 'COMMENT_ADDED').map((a) => ({ kind: 'event', ...a }));
  const msgs = comments.value.map((c) => ({ kind: 'comment', activityId: c.commentId, performedBy: c.authorName,
    message: c.message, createdAt: c.createdAt }));
  return [...events, ...msgs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
});
function eventTitle(a) {
  return { CREATED: 'Ticket created', STATUS_CHANGED: `Status changed to ${a.newValue}`,
    ASSIGNED: a.newValue ? `Ticket assigned to ${a.newValue}` : 'Ticket unassigned' }[a.action] || a.action;
}
async function load() {
  loading.value = true; error.value = '';
  try {
    const [detail, commentData] = await Promise.all([api.getTicket(route.params.id), api.listComments(route.params.id)]);
    ticket.value = detail.ticket; activity.value = detail.activity || []; agents.value = detail.agents || [];
    comments.value = commentData.comments;
    editStatus.value = ticket.value.status; editAgent.value = ticket.value.assignedAgentId || '';
  } catch (e) { error.value = e.message || 'Failed to load ticket'; }
  finally { loading.value = false; }
}
async function saveEdit() {
  saving.value = true;
  try {
    await api.updateTicket(ticket.value.ticketId, { status: editStatus.value, assignedAgentId: editAgent.value || null });
    toast('Ticket updated'); editing.value = false; await load();
  } catch (e) { toast(e.message, 'error'); } finally { saving.value = false; }
}
async function sendComment() {
  if (!message.value.trim()) return;
  sending.value = true;
  try { await api.addComment(ticket.value.ticketId, message.value.trim()); message.value = ''; toast('Comment added'); await load(); }
  catch (e) { toast(e.message, 'error'); } finally { sending.value = false; }
}
async function copyId() { await navigator.clipboard?.writeText(ticket.value.ticketId); toast('Ticket ID copied'); }
async function focusComment() { commentBox.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }); await nextTick(); commentBox.value?.focus(); }
onMounted(load);
</script>
<template>
  <AppLayout>
    <div v-if="loading" class="space-y-4"><div v-for="i in 3" :key="i" class="card h-32 animate-pulse bg-slate-100"></div></div>
    <div v-else-if="error" class="card p-10 text-center" role="alert">
      <p class="font-semibold text-red-600">{{ error }}</p>
      <RouterLink to="/" class="btn-secondary mt-4">Back to tickets</RouterLink></div>
    <template v-else-if="ticket">
      <nav class="flex items-center gap-1.5 text-sm text-slate-500" aria-label="Breadcrumb">
        <RouterLink to="/" class="flex items-center gap-1 hover:text-primary"><Home class="h-4 w-4" /> Home</RouterLink>
        <ChevronRight class="h-4 w-4" /><RouterLink to="/" class="hover:text-primary">Tickets</RouterLink>
        <ChevronRight class="h-4 w-4" /><span class="font-medium text-slate-800">#{{ ticket.ticketId }}</span>
      </nav>
      <section class="card mt-4 p-5 sm:p-6">
        <div class="flex flex-wrap items-start gap-4">
          <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow"><Ticket class="h-7 w-7" /></span>
          <div class="min-w-0 flex-1">
            <h1 class="flex items-center gap-2 text-2xl font-extrabold text-[#12275A] sm:text-3xl">#{{ ticket.ticketId }}
              <button aria-label="Copy ticket ID" class="text-slate-400 hover:text-primary" @click="copyId"><Copy class="h-5 w-5" /></button></h1>
            <p class="mt-1 text-lg text-slate-600">{{ ticket.title }}</p>
            <p class="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
              <CalendarDays class="h-4 w-4" /> Created {{ formatDate(ticket.createdAt) }}</p>
            <div class="mt-3 flex flex-wrap gap-2">
              <Badges :status="ticket.status" /><Badges :priority="ticket.priority" />
              <span class="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">{{ ticket.category }}</span>
            </div>
          </div>
          <div class="flex gap-2">
            <button class="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700" @click="focusComment">
              <MessageCircle class="h-4 w-4" /> Start Conversation</button>
            <button v-if="isAgent" class="btn-primary" @click="editing = !editing"><Pencil class="h-4 w-4" /> Edit Ticket</button>
          </div>
        </div>
        <form v-if="editing && isAgent" class="mt-5 grid gap-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:grid-cols-3" @submit.prevent="saveEdit">
          <label class="text-sm font-semibold text-slate-700">Status
            <select v-model="editStatus" class="input mt-1.5"><option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option></select></label>
          <label class="text-sm font-semibold text-slate-700">Assigned agent
            <select v-model="editAgent" class="input mt-1.5"><option value="">Unassigned</option>
              <option v-for="a in agents" :key="a.id" :value="a.id">{{ a.name }}</option></select></label>
          <div class="flex items-end gap-2">
            <button type="submit" class="btn-primary" :disabled="saving">{{ saving ? 'Saving…' : 'Save changes' }}</button>
            <button type="button" class="btn-secondary" @click="editing = false">Cancel</button></div>
        </form>
      </section>
      <div class="mt-5 grid items-start gap-5 xl:grid-cols-[1fr_340px]">
        <div class="space-y-5">
          <section class="card p-5 sm:p-6">
            <h2 class="text-lg font-bold">Ticket Information</h2>
            <h3 class="mt-5 flex items-center gap-2 font-semibold"><FileText class="h-5 w-5 text-slate-500" /> Description</h3>
            <p class="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-[15px] leading-relaxed text-slate-700">{{ ticket.description }}</p>
            <template v-if="ticket.attachments?.length">
              <h3 class="mt-5 font-semibold">Attachments</h3>
              <ul class="mt-2 space-y-2">
                <li v-for="a in ticket.attachments" :key="a.key" class="flex items-center gap-3 rounded-lg border border-slate-200 px-3.5 py-2.5">
                  <img v-if="a.downloadUrl && a.contentType?.startsWith('image/')" :src="a.downloadUrl" alt="" class="h-10 w-10 rounded object-cover" />
                  <FileText v-else class="h-6 w-6 text-red-500" />
                  <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ a.fileName }}</span>
                  <a v-if="a.downloadUrl" :href="a.downloadUrl" :download="a.fileName" target="_blank" rel="noopener"
                    class="flex items-center gap-1 text-sm font-semibold text-primary hover:underline"><Download class="h-4 w-4" /> Download</a>
                </li></ul>
            </template>
          </section>
          <section class="card p-5 sm:p-6">
            <h2 class="flex items-center gap-2 text-lg font-bold"><MessageCircle class="h-5 w-5" /> Ticket Activity Log</h2>
            <div v-if="timeline.length" class="relative ml-2 mt-6 space-y-4 border-l-2 border-slate-200 pl-6">
              <div v-for="item in timeline" :key="item.activityId" class="relative">
                <span :class="['absolute -left-[31px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-white', item.kind === 'comment' ? 'bg-primary' : 'bg-slate-400']"></span>
                <div class="rounded-xl border border-slate-200 p-4">
                  <div class="flex flex-wrap items-center gap-2.5">
                    <span :class="['flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold', item.kind === 'comment' ? 'bg-primary text-white' : 'bg-slate-600 text-white']">
                      {{ initials(item.performedBy) }}</span>
                    <span class="font-semibold">{{ item.kind === 'comment' ? item.performedBy : eventTitle(item) }}</span>
                    <span v-if="item.kind === 'event'" class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">System Event</span>
                    <span class="ml-auto text-xs text-slate-400">by {{ item.performedBy }} · {{ formatDateTime(item.createdAt) }}</span>
                  </div>
                  <p v-if="item.message" class="mt-2.5 text-sm leading-relaxed text-slate-600">{{ item.message }}</p>
                </div>
              </div>
            </div>
            <p v-else class="mt-4 text-sm text-slate-400">No activity yet.</p>
          </section>
          <section class="card p-5 sm:p-6">
            <h2 class="flex items-center gap-2 text-lg font-bold"><MessageCircle class="h-5 w-5" /> Conversations</h2>
            <div v-if="comments.length" class="mt-5 space-y-4">
              <div v-for="c in comments" :key="c.commentId" class="flex gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-primary">{{ initials(c.authorName) }}</span>
                <div class="min-w-0 flex-1 rounded-xl bg-slate-50 p-3.5">
                  <p class="text-sm"><span class="font-semibold">{{ c.authorName }}</span>
                    <span class="ml-2 rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">{{ c.authorRole }}</span>
                    <span class="float-right text-xs text-slate-400">{{ formatDateTime(c.createdAt) }}</span></p>
                  <p class="mt-1.5 whitespace-pre-wrap text-sm text-slate-600">{{ c.message }}</p>
                </div>
              </div>
            </div>
            <div v-else class="py-8 text-center">
              <MessageCircle class="mx-auto h-12 w-12 text-slate-300" />
              <p class="mt-3 font-semibold">No conversations yet</p>
              <p class="mt-1 text-sm text-slate-400">Start a conversation to discuss this ticket</p>
            </div>
            <form class="mt-5" @submit.prevent="sendComment">
              <label class="label" for="comment">Add a comment</label>
              <textarea id="comment" ref="commentBox" v-model="message" rows="3" class="input" placeholder="Write your reply…" maxlength="2000"></textarea>
              <button type="submit" class="btn-primary mt-3" :disabled="sending || !message.trim()">
                <Send class="h-4 w-4" /> {{ sending ? 'Sending…' : 'Submit Comment' }}</button>
            </form>
          </section>
        </div>
        <aside class="space-y-5">
          <section class="card p-5">
            <h2 class="text-lg font-bold">Details</h2>
            <dl class="mt-4 space-y-3.5 text-sm">
              <div class="flex justify-between gap-4"><dt class="text-slate-500">Customer</dt><dd class="text-right font-medium">{{ ticket.customerName }}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-slate-500">Assigned to</dt><dd class="text-right font-medium">{{ ticket.assignedAgentName || 'Unassigned' }}</dd></div>
              <div class="flex justify-between gap-4"><dt class="text-slate-500">Category</dt><dd class="text-right font-medium">{{ ticket.category }}</dd></div>
              <div class="flex items-center justify-between gap-4"><dt class="text-slate-500">Priority</dt><dd><Badges :priority="ticket.priority" /></dd></div>
              <div class="flex items-center justify-between gap-4"><dt class="text-slate-500">Status</dt><dd><Badges :status="ticket.status" /></dd></div>
            </dl>
          </section>
          <section class="card p-5">
            <h2 class="text-lg font-bold">Timeline</h2>
            <div class="mt-4 space-y-4 text-sm">
              <p class="flex gap-3"><span class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500"></span>
                <span><span class="block font-semibold">Created</span><span class="text-slate-500">{{ formatDateTime(ticket.createdAt) }}</span></span></p>
              <p class="flex gap-3"><span class="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-primary"></span>
                <span><span class="block font-semibold">Last updated</span><span class="text-slate-500">{{ formatDateTime(ticket.updatedAt) }}</span></span></p>
            </div>
          </section>
        </aside>
      </div>
    </template>
  </AppLayout>
</template>
