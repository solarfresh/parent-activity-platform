<script setup lang="ts">
import { ref } from "vue";

import type { LoginProvider } from "@/services/login";

// Shelter sign (US-061): login only. Shared by landing and
// town entrance; the full shelter does not fit the town map.
defineProps<{ userName: string | null }>();
const emit = defineEmits<{
  login: [provider: LoginProvider];
  logout: [];
}>();
const expanded = ref(false);
</script>

<template>
  <div class="sign">
    <template v-if="userName">
      <span>{{ userName }}</span>
      <button type="button" @click="emit('logout')">離開</button>
    </template>
    <template v-else>
      <button type="button" @click="expanded = !expanded">
        家長登入
      </button>
      <div v-if="expanded" class="providers">
        <button type="button" @click="emit('login', 'google')">
          G
        </button>
        <button type="button" disabled>LINE</button>
        <button type="button" disabled>M</button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.sign {
  position: relative;
  display: grid;
  gap: 0.75rem;
  justify-items: center;
}
.providers{grid-template-columns:repeat(3,1fr);
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: 50%;
  transform: translateX(-50%);
  display: grid;
  gap: 0.5rem;
  width: 12rem;
}
button {
  padding: 0.75rem 1rem;
}
</style>
