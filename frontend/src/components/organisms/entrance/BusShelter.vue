<script setup lang="ts">
import BusShelterSign from "@/components/molecules/entrance/BusShelterSign.vue";
import type { LoginProvider } from "@/services/login";

// Waiting shelter (US-061 D07-D09): roof theme, backboard
// example and features, sign for login only. Landing and town
// entrance share this shape; login logic stays in services.
defineProps<{ userName: string | null }>();
const emit = defineEmits<{
  login: [provider: LoginProvider];
  logout: [];
}>();
</script>

<template>
  <section class="bus-shelter">
    <svg class="roof-picture" viewBox="0 0 600 70" aria-hidden="true">
      <polygon points="20,58 300,8 580,58 540,58 300,26 60,58" fill="#8a5a3b" />
      <rect x="70" y="52" width="460" height="14" rx="7" fill="#a9744f" />
    </svg>
    <header class="roof">
      巴茲兔 Buzto——陪孩子看一個會跟著選擇走的故事
    </header>
    <div class="backboard">
      <p class="example">
        「先看一看，再問一問」：小兔子到公園想加入球賽，孩子選先看還是先問，劇情跟著走。
      </p>
      <ul class="features">
        <li><strong>故事聽孩子的</strong>：每次選擇，都會走出不一樣的劇情。</li>
        <li><strong>停一下，一起想</strong>：留白給爸媽跟孩子，邊看邊聊。</li>
        <li><strong>下一站，自由選</strong>：回到小鎮地圖，挑個新地方出發！</li>
      </ul>
    </div>
    <svg class="bench-picture" viewBox="0 0 600 60" aria-hidden="true">
      <rect x="90" y="18" width="420" height="12" rx="6" fill="#c98f5f" />
      <rect x="120" y="30" width="14" height="24" fill="#8a5a3b" />
      <rect x="466" y="30" width="14" height="24" fill="#8a5a3b" />
    </svg>
    <svg class="ground-picture" viewBox="0 0 600 50" aria-hidden="true">
      <rect x="0" y="18" width="600" height="32" fill="#d9c7a7" />
      <rect x="0" y="34" width="600" height="8" fill="#fff8ec" opacity="0.7" />
    </svg>
    <BusShelterSign :user-name="userName" @login="emit('login', $event)" @logout="emit('logout')" />
  </section>
</template>

<style scoped>
.bus-shelter {
  display: grid;
  gap: 0.75rem;
  max-width: 36rem;
  margin: 0 auto;
  padding: 1.5rem;
  background: linear-gradient(#bfe3f2, #eaf7e2);
  border-radius: 1rem;
}
.roof-picture,
.bench-picture {
  width: 100%;
  height: auto;
}
.bus-shelter {
  position: relative;
  border-left: 14px solid #8a5a3b;
  border-right: 14px solid #8a5a3b;
}
.ground-picture {
  width: 100%;
  height: auto;
}
.backboard {
  background: #fff8ec;
  border: 6px solid #a9744f;
  border-radius: 0.75rem;
  padding: 1rem 1.25rem;
}
.roof {
  font-size: 1.25rem;
  font-weight: 700;
  text-align: center;
}
.features {
  display: grid;
  gap: 0.5rem;
  padding-left: 1.25rem;
}
</style>
