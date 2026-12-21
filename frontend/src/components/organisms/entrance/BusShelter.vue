<script setup lang="ts">
import BusShelterSign from "@/components/organisms/entrance/BusShelterSign.vue";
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
    <BusShelterSign :user-name="userName" @login="emit('login', $event)" @logout="emit('logout')" />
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
</style>
