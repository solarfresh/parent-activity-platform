<script setup lang="ts">
import { computed } from "vue";

import type { ToastStackEmits, ToastStackProps } from "@/interfaces/controls";

/**
 * Toast stack (toast T02): a controls molecule — pure
 * presentation, state given as props, dismissal reported as an
 * event; it never touches the store (the organism container
 * connects the two). Errors show in the centre so parents
 * cannot miss them; warnings and info messages sit top-right,
 * clear of the stage while a child is watching.
 */
const props = defineProps<ToastStackProps>();
const emit = defineEmits<ToastStackEmits>();

const centre = computed(() =>
  props.toasts.filter((toast) => toast.severity === "error"),
);
const corner = computed(() =>
  props.toasts.filter((toast) => toast.severity !== "error"),
);
</script>

<template>
  <div v-if="centre.length" class="toast-stack toast-stack--centre">
    <div
      v-for="toast in centre"
      :key="toast.id"
      class="toast toast--error"
      role="alert"
    >
      <span class="toast__message">{{ toast.message }}</span>
      <button
        type="button"
        class="toast__close"
        aria-label="關閉訊息"
        @click="emit('dismiss', toast.id)"
      >
        ×
      </button>
    </div>
  </div>
  <div v-if="corner.length" class="toast-stack toast-stack--corner">
    <div
      v-for="toast in corner"
      :key="toast.id"
      class="toast"
      :class="`toast--${toast.severity}`"
      role="status"
    >
      <span class="toast__message">{{ toast.message }}</span>
      <button
        type="button"
        class="toast__close"
        aria-label="關閉訊息"
        @click="emit('dismiss', toast.id)"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
}
.toast-stack--centre {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  align-items: center;
  width: min(92vw, 480px);
}
.toast-stack--corner {
  top: 16px;
  right: 16px;
  align-items: flex-end;
  width: min(92vw, 360px);
}
.toast {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 14px 16px;
  border: 4px solid #3d2c29;
  border-radius: 18px;
  background: #fffdf7;
  box-shadow: 0 6px 0 rgba(61, 44, 41, 0.85);
  color: #3d2c29;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.4;
  pointer-events: auto;
}
.toast--error {
  background: #ffe3e0;
}
.toast--warning {
  background: #fff3c4;
}
.toast__message {
  flex: 1;
}
.toast__close {
  display: grid;
  place-items: center;
  padding: 0;
  flex: none;
  width: 32px;
  height: 32px;
  border: 3px solid #3d2c29;
  border-radius: 50%;
  background: #fffdf7;
  color: #3d2c29;
  font-size: 18px;
  font-weight: 900;
  line-height: 1;
  cursor: pointer;
}
</style>
