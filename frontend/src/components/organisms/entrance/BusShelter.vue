<script setup lang="ts">
import shelterArt from "@/assets/entrance/bus-shelter.webp";
import BusShelterSign from "@/components/molecules/entrance/BusShelterSign.vue";
import type { LoginProvider } from "@/services/login";

// Waiting shelter (US-061 D07-D09, T04): illustration art with
// HTML text overlay. Roof theme, backboard example/features,
// sign for login only. Fixed 16:9 scene, one screen.
defineProps<{ userName: string | null }>();
const emit = defineEmits<{
  login: [provider: LoginProvider];
  logout: [];
}>();
</script>

<template>
  <section class="bus-shelter">
    <img class="art" :src="shelterArt" alt="" aria-hidden="true" />
    <header class="roof">
      巴茲兔 Buzto——陪孩子看一個會跟著選擇走的故事
    </header>
    <div class="backboard-left">
      <p class="example">
        「先看一看，再問一問」：小兔子到公園想加入球賽，孩子選先看還是先問，劇情跟著走。
      </p>
    </div>
    <div class="backboard-right">
      <ul class="features">
        <li><strong>故事聽孩子的</strong>：每次選擇，都會走出不一樣的劇情。</li>
        <li><strong>停一下，一起想</strong>：留白給爸媽跟孩子，邊看邊聊。</li>
        <li><strong>下一站，自由選</strong>：回到小鎮地圖，挑個新地方出發！</li>
      </ul>
    </div>
    <div class="sign">
      <BusShelterSign
        :user-name="userName"
        @login="emit('login', $event)"
        @logout="emit('logout')"
      />
    </div>
  </section>
</template>

<style scoped>
.bus-shelter {
  position: relative;
  width: min(100vw, calc(100dvh * 16 / 9));
  aspect-ratio: 16 / 9;
  overflow: hidden;
}
.art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.roof {
  position: absolute;
  top: 4%;
  left: 50%;
  transform: translateX(-50%);
  width: 72%;
  text-align: center;
  font-size: clamp(1rem, 2.4vw, 1.6rem);
  font-weight: 700;
  color: #5b3a22;
  background: rgba(255, 248, 236, 0.88);
  border-radius: 999px;
  padding: 0.45em 1em;
}
.backboard-left,.backboard-right {
  position: absolute;
  top: 28%;
  width: 20%;
  display: grid;
  font-size: clamp(0.75rem,1.4vw,1rem);
  line-height: 1.5;
  gap: 1rem;
  transform: perspective(900px) rotateY(14deg);
  transform-origin: left center;
  background: rgba(255, 248, 236, 0.92);
  border-radius: 0.4rem;
  padding: 0.5rem 0.65rem;
  color: #5b3a22;
}
.backboard-left{left:16%;}
.backboard-right{left:38%;}
.features {
  display: grid;
  gap: 0.5rem;
  padding-left: 1.25rem;
}
.sign {
  position: absolute;
  right: 6%;
  top: 30%;
  width: 24%;
}
</style>
