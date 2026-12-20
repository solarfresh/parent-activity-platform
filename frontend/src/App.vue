<script setup lang="ts">
import { onMounted } from "vue";
import { RouterView } from "vue-router";

import AuthStatus from "@/components/organisms/AuthStatus.vue";
import ToastContainer from "@/components/organisms/controls/ToastContainer.vue";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

// Screen navigation is the router's job (T07): map, picker, and
// player are routes in src/router.ts; this shell renders the
// current route plus the toast overlay (toast T02), mounted once
// so parent messages survive route changes. Login state loads
// once on startup (US-056 T03); failure surfaces as a toast.
const auth = useAuthStore();
const toast = useToastStore();
onMounted(() => {
  auth.loadMe().catch(() => toast.pushError("api.network"));
});
</script>

<template>
  <AuthStatus />
  <RouterView />
  <ToastContainer />
</template>
