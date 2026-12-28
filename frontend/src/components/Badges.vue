<script setup>
defineProps({ status: String, priority: String });
const statusCls = { 'Open': 'bg-blue-50 text-blue-700 ring-blue-200', 'In Progress': 'bg-amber-50 text-amber-700 ring-amber-200',
  'Resolved': 'bg-emerald-50 text-emerald-700 ring-emerald-200', 'Closed': 'bg-slate-100 text-slate-600 ring-slate-300' };
const dotCls = { 'Open': 'bg-blue-500', 'In Progress': 'bg-amber-500', 'Resolved': 'bg-emerald-500', 'Closed': 'bg-slate-400' };
const priCls = { High: 'bg-red-50 text-red-700 ring-red-200', Medium: 'bg-orange-50 text-orange-700 ring-orange-200', Low: 'bg-sky-50 text-sky-700 ring-sky-200' };
</script>
<template>
  <span v-if="status" :class="['inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', statusCls[status]]">
    <span :class="['h-1.5 w-1.5 rounded-full', dotCls[status]]"></span>{{ status }}</span>
  <span v-if="priority" :class="['inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1', priCls[priority]]">{{ priority }}</span>
</template>
