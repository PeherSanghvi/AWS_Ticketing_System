<script setup>
import { ref, reactive } from 'vue';
import { X, UploadCloud, FileText, Image as ImageIcon, Trash2 } from 'lucide-vue-next';
import { api } from '../services/api.js';
import { CATEGORIES, PRIORITIES, validateFile } from '../utils/format.js';
import { toast } from '../services/toast.js';
const emit = defineEmits(['close', 'created']);
const form = reactive({ title: '', description: '', category: '', priority: 'Medium' });
const errors = reactive({}); const files = ref([]); const dragging = ref(false);
const submitting = ref(false); const fileInput = ref(null);
function addFiles(list) {
  for (const file of list) {
    const err = validateFile(file);
    if (err) { toast(`${file.name}: ${err}`, 'error'); continue; }
    files.value.push({ file, progress: 0, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null });
  }
}
function validate() {
  errors.title = form.title.trim().length >= 5 ? '' : 'Title must be at least 5 characters.';
  errors.description = form.description.trim().length >= 10 ? '' : 'Description must be at least 10 characters.';
  errors.category = form.category ? '' : 'Please select a category.';
  return !errors.title && !errors.description && !errors.category;
}
async function submit() {
  if (!validate()) return;
  submitting.value = true;
  try {
    const attachments = [];
    for (const item of files.value) {
      const meta = await api.uploadFile(item.file, (p) => { item.progress = p; });
      attachments.push({ key: meta.key, fileName: meta.fileName, contentType: meta.contentType, size: meta.size,
        ...(meta.downloadUrl ? { downloadUrl: meta.downloadUrl } : {}) });
    }
    await api.createTicket({ title: form.title.trim(), description: form.description.trim(),
      category: form.category, priority: form.priority, attachments });
    toast('Ticket created successfully');
    emit('created'); emit('close');
  } catch (e) { toast(e.message || 'Failed to create ticket', 'error'); }
  finally { submitting.value = false; }
}
</script>
<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-labelledby="create-title"
    @click.self="emit('close')" @keydown.esc="emit('close')">
    <div class="max-h-[92vh] w-full max-w-[640px] overflow-y-auto rounded-2xl bg-white p-2 shadow-xl">
      <div class="flex items-start justify-between px-6 pt-5">
        <div><h2 id="create-title" class="text-xl font-semibold">Create a New support ticket</h2>
        <p class="mt-1 text-sm text-slate-500">Fill in the required details to raise a new ticket</p></div>
        <button aria-label="Close" class="rounded-md border border-slate-300 p-1 text-slate-700 hover:bg-slate-50" @click="emit('close')"><X class="h-4 w-4" /></button>
      </div>
      <form class="space-y-4 px-6 py-5" @submit.prevent="submit" novalidate>
        <div>
          <label class="label" for="ct-title">Subject</label>
          <input id="ct-title" v-model="form.title" class="input" placeholder="Enter a short title for your issue" />
          <p v-if="errors.title" class="mt-1 text-xs font-medium text-red-600">{{ errors.title }}</p>
        </div>
        <div>
          <label class="label" for="ct-desc">Description</label>
          <textarea id="ct-desc" v-model="form.description" rows="6" class="input" placeholder="Describe your issue..."></textarea>
          <p v-if="errors.description" class="mt-1 text-xs font-medium text-red-600">{{ errors.description }}</p>
        </div>
        <div>
          <div>
            <label class="label" for="ct-cat">Category</label>
            <select id="ct-cat" v-model="form.category" class="input">
              <option value="" disabled>Select category</option>
              <option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
            </select>
            <p v-if="errors.category" class="mt-1 text-xs font-medium text-red-600">{{ errors.category }}</p>
          </div>
          <div>
            <span class="label">Priority</span>
            <div class="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Priority">
              <button v-for="p in ['High','Medium','Low']" :key="p" type="button" role="radio" :aria-checked="form.priority === p"
                :class="['flex items-center gap-2 rounded-lg border px-5 py-2.5 text-sm font-medium', form.priority === p ? 'border-primary bg-blue-50 text-primary' : 'border-slate-300 text-slate-700 hover:bg-slate-50']"
                @click="form.priority = p">
                <span :class="['h-2 w-2 rounded-full', p === 'High' ? 'bg-red-600' : p === 'Medium' ? 'bg-amber-500' : 'bg-green-600']"></span>{{ p }}</button>
            </div>
          </div>
        </div>
        <div>
          <span class="label">Attachments</span>
          <div :class="['rounded-xl border-2 border-dashed p-5 text-center transition', dragging ? 'border-primary bg-blue-50' : 'border-slate-300']"
            @dragover.prevent="dragging = true" @dragleave="dragging = false"
            @drop.prevent="dragging = false; addFiles($event.dataTransfer.files)">
            <UploadCloud class="mx-auto h-7 w-7 text-primary" />
            <p class="mt-2 text-sm font-medium text-slate-800">
              <button type="button" class="hover:underline" @click="fileInput.click()">Click to upload or drag and drop your file here.</button></p>
            <p class="mt-1.5 text-xs text-slate-500">JPG, PNG, or PDF, max 5MB each</p>
            <input ref="fileInput" type="file" class="hidden" multiple accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
              aria-label="Choose attachment files" @change="addFiles($event.target.files); $event.target.value = ''" />
          </div>
          <ul v-if="files.length" class="mt-3 space-y-2">
            <li v-for="(item, i) in files" :key="i" class="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
              <img v-if="item.preview" :src="item.preview" alt="" class="h-10 w-10 rounded object-cover" />
              <FileText v-else class="h-8 w-8 text-red-500" />
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-medium">{{ item.file.name }}</p>
                <p class="text-xs text-slate-400">{{ (item.file.size / 1024).toFixed(0) }} KB</p>
                <div v-if="submitting" class="mt-1 h-1.5 rounded bg-slate-100">
                  <div class="h-1.5 rounded bg-primary transition-all" :style="{ width: item.progress + '%' }"></div></div>
              </div>
              <button type="button" aria-label="Remove file" class="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                @click="files.splice(i, 1)"><Trash2 class="h-4 w-4" /></button>
            </li>
          </ul>
        </div>
        <div class="flex gap-3 pt-2">
          <button type="button" class="btn-secondary flex-1 py-3.5" :disabled="submitting" @click="emit('close')">Cancel</button>
          <button type="submit" class="btn-primary flex-1 py-3.5" :disabled="submitting">
            <span v-if="submitting" class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
            {{ submitting ? 'Submitting…' : 'Submit Ticket' }}</button>
        </div>
      </form>
    </div>
  </div>
</template>
