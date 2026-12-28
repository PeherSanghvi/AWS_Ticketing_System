<script setup>
import { CheckCircle2, AlertCircle } from 'lucide-vue-next';
import { toasts } from '../services/toast.js';
</script>
<template>
  <div class="fixed bottom-5 right-5 z-[60] space-y-2" aria-live="polite">
    <div v-for="t in toasts" :key="t.id"
      class="flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg">
      <CheckCircle2 v-if="t.type === 'success'" class="h-5 w-5 text-emerald-400" />
      <AlertCircle v-else class="h-5 w-5 text-red-400" />{{ t.message }}
    </div>
  </div>
</template>
