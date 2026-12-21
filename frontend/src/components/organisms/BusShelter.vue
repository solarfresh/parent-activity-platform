<script setup lang="ts">
import { ref } from "vue";

import type { LoginProvider } from "@/services/login";

// Waiting shelter (US-061 D07-D09): roof theme, backboard
// example and features, sign for login only. Landing and town
// entrance share this shape; login logic stays in services.
defineProps<{ userName: string | null }>();
const emit = defineEmits<{
  login: [provider: LoginProvider];
  logout: [];
}>();
const expanded = ref(false);
</script>

<template>
  <section class="bus-shelter">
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
            Google 登入
          </button>
          <button type="button" disabled>LINE 登入（即將開放）</button>
          <button type="button" disabled>Meta 登入（即將開放）</button>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.bus-shelter {
  display: grid;
  gap: 1rem;
  max-width: 36rem;
  margin: 0 auto;
  padding: 1.5rem;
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
.sign {
  display: grid;
  gap: 0.75rem;
  justify-items: center;
}
.providers {
  display: grid;
  gap: 0.5rem;
  width: min(20rem, 100%);
}
button {
  padding: 0.75rem 1rem;
}
</style>
