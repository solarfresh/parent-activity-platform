<script setup lang="ts">
import shelterArt from "@/assets/entrance/bus-shelter.webp";
import BusShelterSign from "@/components/molecules/entrance/BusShelterSign.vue";
import type { LoginProvider } from "@/services/login";

// Landing shelter: soft illustration, HTML text and clear
// high-contrast buttons. Shelter stays main visual.
defineProps<{ userName: string | null }>();
const emit = defineEmits<{
  login: [provider: LoginProvider];
  logout: [];
  enter: [];
}>();
</script>

<template>
  <section class="bus-shelter">
    <img class="art" :src="shelterArt" alt="巴茲兔候車亭" />
    <header class="theme">
      陪孩子看一個會跟著選擇走的故事
    </header>
    <div class="copy">
      <p>「先看一看，再問一問」：孩子選先看還是先問，劇情跟著走。</p>
      <ul>
        <li>故事聽孩子的</li>
        <li>停一下，一起想</li>
        <li>下一站，自由選</li>
      </ul>
    </div>
    <div class="actions">
      <button class="enter" type="button" @click="emit('enter')">
        進入小鎮
      </button>
      <BusShelterSign
        :user-name="userName"
        @login="emit('login', $event)"
        @logout="emit('logout')"
      />
    </div>
  </section>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;700&family=Noto+Serif+TC:wght@700;900&display=swap');
.bus-shelter{position:relative;width:min(100vw,calc(100dvh*16/9));aspect-ratio:16/9;overflow:hidden}
.art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.theme{position:absolute;top:14%;left:5%;width:32%;color:#5b3a22;font-weight:800;font-size:1.6rem;font-family:'Noto Serif TC',serif;background:transparent}
.copy{font-family:'Noto Sans TC',sans-serif;position:absolute;left:5%;bottom:24%;width:32%;background:rgba(255,248,236,.94);color:#5b3a22;border-radius:1rem;padding:1rem}
.actions{position:absolute;left:50%;bottom:5%;transform:translateX(-50%);display:flex;gap:1rem;align-items:center}
.enter{background:#c65d3a;color:#fff;border:0;border-radius:999px;padding:.9rem 2.2rem;font-size:1.1rem;font-weight:700;cursor:pointer}
</style>
