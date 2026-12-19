<script setup lang="ts">
import { RouterView } from "vue-router";

import ToastStack from "@/components/ToastStack.vue";

// Screen navigation is the router's job (T07): map, picker, and
// player are routes in src/router.ts; this shell renders the
// current route plus the toast overlay (toast T02), mounted once
// so parent messages survive route changes.
</script>

<template>
  <RouterView />
  <ToastStack />
</template>
