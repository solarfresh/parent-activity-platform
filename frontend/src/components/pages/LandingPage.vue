<script setup lang="ts">
import { useRouter } from "vue-router";

import BusShelter from "@/components/organisms/entrance/BusShelter.vue";
import { startLogin, type LoginProvider } from "@/services/login";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

// Landing (US-061): free materials stay public; login unlocks
// co-editing. The map is reachable without logging in.
const router = useRouter();
const auth = useAuthStore();
const toast = useToastStore();

function onLogin(provider: LoginProvider) {
  if (!startLogin(provider)) {
    toast.push({
      message: "登入尚未設定，請聯絡平台維護者。",
      severity: "error",
      code: "auth.not-configured",
    });
  }
}

async function onLogout() {
  await auth.logout();
}
</script>

<template>
  <main>
    <BusShelter
      :user-name="auth.user?.name ?? null"
      @login="onLogin"
      @logout="onLogout"
    />
    <p class="enter">
      <button type="button" @click="router.push({ name: 'map' })">
        進入小鎮
      </button>
    </p>
  </main>
</template>

<style scoped>
.enter {
  text-align: center;
}
button {
  padding: 0.75rem 1.5rem;
}
</style>
