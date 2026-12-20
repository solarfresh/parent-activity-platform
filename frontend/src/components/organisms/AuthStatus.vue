<script setup lang="ts">
import { useRouter } from "vue-router";

import { useAuthStore } from "@/stores/auth";

// Login state presentation (US-056 T03): visual design is
// US-061; this is the functional shape only.
const auth = useAuthStore();
const router = useRouter();
</script>

<template>
  <div class="auth-status">
    <span v-if="!auth.loaded">…</span>
    <template v-else-if="auth.isLoggedIn">
      <span>{{ auth.user?.name }}</span>
      <button type="button" @click="() => auth.logout()">登出</button>
    </template>
    <button
      v-else
      type="button"
      @click="() => router.push({ name: 'login' })"
    >
      家長登入
    </button>
  </div>
</template>

<style scoped>
.auth-status {
  position: fixed;
  top: 0.75rem;
  right: 0.75rem;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  z-index: 10;
}
</style>
