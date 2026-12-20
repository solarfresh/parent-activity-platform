<script setup lang="ts">
import { useRouter } from "vue-router";

// Login page skeleton (US-056 T02): provider buttons are wired
// by US-052 T06 / US-053 / US-059; not logged in is not forced
// here while materials are public reading.
const router = useRouter();
</script>

<template>
  <main class="login-page">
    <h1>家長登入</h1>
    <p>用第三方帳號登入，不用另外記密碼。</p>
    <div class="login-providers">
      <button type="button" disabled>Google 登入（即將開放）</button>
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
