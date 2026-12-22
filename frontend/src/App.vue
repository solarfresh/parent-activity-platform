<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RouterView } from "vue-router";

import ToastContainer from "@/components/organisms/controls/ToastContainer.vue";
import { useAuthStore } from "@/stores/auth";
import { useConfigStore } from "@/stores/config";
import { useToastStore } from "@/stores/toast";

// Screen navigation is the router's job (T07): map, picker, and
// player are routes in src/router.ts; this shell renders the
// current route plus the toast overlay (toast T02), mounted once
// so parent messages survive route changes. Login state loads
// once on startup (US-056 T03); failure surfaces as a toast.
//
// Runtime config (issue #189 T02) is the startup gate: pages
// render only after it loads. Config failing means the backend
// is unreachable, and the materials come from the same backend,
// so the shell shows a startup error with retry instead of
// pages that each fail on their own.
const auth = useAuthStore();
const config = useConfigStore();
const toast = useToastStore();
const configFailed = ref(false);

async function loadConfig() {
  configFailed.value = false;
  try {
    await config.load();
  } catch {
    configFailed.value = true;
  }
}

onMounted(() => {
  void loadConfig();
  auth.loadMe().catch(() => toast.pushError("api.network"));
});
</script>

<template>
  <RouterView v-if="config.loaded" />
  <main v-else-if="configFailed" class="startup-error">
    <h1>連不上平台</h1>
    <p>目前無法連線到後端，教材也無法載入。請稍後再試。</p>
    <button type="button" @click="loadConfig">重新載入</button>
  </main>
  <main v-else class="startup-loading">
    <p>載入中…</p>
  </main>
  <ToastContainer />
</template>

<style scoped>
.startup-error,
.startup-loading {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 1rem;
  min-height: 100dvh;
  padding: 2rem;
  text-align: center;
}
</style>
