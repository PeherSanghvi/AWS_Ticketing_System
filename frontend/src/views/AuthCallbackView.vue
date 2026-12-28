<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { handleCallback } from '../services/auth.js';
const router = useRouter(); const error = ref('');
onMounted(async () => {
  try { await handleCallback(); router.replace('/'); }
  catch (e) { error.value = 'Sign-in failed. Please try again.'; }
});
</script>
<template>
  <div class="flex min-h-screen items-center justify-center bg-white p-4 text-center">
    <div v-if="error"><p class="font-semibold text-red-600">{{ error }}</p>
      <RouterLink to="/login" class="btn-primary mt-4">Back to login</RouterLink></div>
    <p v-else class="flex items-center gap-3 font-medium text-slate-600">
      <span class="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-primary"></span>Completing sign-in…</p>
  </div>
</template>
