<script setup lang="ts">
import { onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";

import { googleLogin } from "@/api/authApi";
import { useAuthStore } from "@/stores/auth";
import { useToastStore } from "@/stores/toast";

// Google entry (US-052 T06): authorization-code redirect flow.
// State guards against forged callbacks; the backend exchanges
// the code with the client secret, frontend identity is untrusted.
const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const toast = useToastStore();

const STATE_KEY = "google-login-state";

function redirectUri(): string {
  return `${window.location.origin}/login`;
}

function startGoogleLogin() {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as
    | string
    | undefined;
  if (!clientId) {
    toast.push({
      message: "Google 登入尚未設定，請聯絡平台維護者。",
      severity: "error",
      code: "auth.google-not-configured",
    });
    return;
  }
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE_KEY, state);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
  });
  window.location.href =
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

onMounted(async () => {
  const code = route.query.code;
  if (typeof code !== "string") return;
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  if (!expected || route.query.state !== expected) {
    toast.push({
      message: "登入驗證失敗，請重新登入。",
      severity: "error",
      code: "auth.state-mismatch",
    });
    return;
  }
  try {
    auth.user = await googleLogin(code, redirectUri());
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
      <button type="button" @click="startGoogleLogin">Google 登入</button>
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
