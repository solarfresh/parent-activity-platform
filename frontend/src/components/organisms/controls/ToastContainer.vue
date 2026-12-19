<script setup lang="ts">
import ToastStack from "@/components/molecules/controls/ToastStack.vue";
import { useToastStore } from "@/stores/toast";

/**
 * Toast container (toast T02): the organism that connects the
 * toast store to the ToastStack molecule — queue and timers live
 * in the store, presentation lives in the molecule, this layer
 * only passes props down and dismissal back up. Mounted once in
 * App so parent messages survive route changes.
 */
const store = useToastStore();
</script>

<template>
  <ToastStack :toasts="store.toasts" @dismiss="store.dismiss" />
</template>
