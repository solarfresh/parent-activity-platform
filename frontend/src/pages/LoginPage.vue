<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";

import {
  finishGoogleLogin,
  startGoogleLogin,
} from "@/services/googleLogin";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const toast = useToastStore();

function onGoogleLogin() {
  if (!startGoogleLogin()) {
    toast.push({
      message: "Google 登入尚未設定，請聯絡平台維護者。",
      severity: "error",
      code: "auth.google-not-configured",
    });
  }
}

onMounted(async () => {
  const code = route.query.code;
  if (typeof code !== "string") return;
  try {
    auth.user = await finishGoogleLogin(code, route.query.state);
    auth.loaded = true;
    await router.push({ name: "map" });
  } catch {
    toast.push({
      message: "Google 登入失敗，請再試一次。",
      severity: "error",
      code: "auth.google-failed",
    });
  }
});
</script>

<template>
  <main class="login-page">
    <h1>家長登入</h1>
    <p>用第三方帳號登入，不用另外記密碼。</p>
    <div class="login-providers">
      <button type="button" @click="onGoogleLogin">Google 登入</button>
      <button type="button" disabled>LINE 登入（即將開放）</button>
      <button type="button" disabled>Meta 登入（即將開放）</button>
    </div>
    <button type="button" @click="() => router.push({ name: 'map' })">
      回小鎮地圖
    </button>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  gap: 1rem;
  justify-items: center;
  padding: 2rem 1rem;
}
.login-providers {
  display: grid;
  gap: 0.75rem;
  width: min(20rem, 100%);
}
.login-providers button {
  padding: 0.75rem 1rem;
}
</style>
