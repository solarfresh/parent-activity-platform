<script setup lang="ts">
import shelterArt from "@/assets/entrance/bus-shelter.webp";
import BusShelterSign from "@/components/molecules/entrance/BusShelterSign.vue";
import type { LoginProvider } from "@/services/login";

// Waiting shelter (US-061 T04): illustration carries text;
// transparent buttons overlay door/sign for interaction.
defineProps<{ userName: string | null }>();
const emit = defineEmits<{
  login: [provider: LoginProvider];
  logout: [];
  enter: [];
}>();
</script>

<template>
  <section class="bus-shelter">
    <img class="art" :src="shelterArt" alt="巴茲兔 Buzto 候車亭" />
    <button
      class="hotspot enter-hotspot"
      type="button"
      aria-label="進入小鎮"
      @click="emit('enter')"
    />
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
.hotspot {
  border-radius: 1rem;
  animation: breathe 2.4s ease-in-out infinite;
  position: absolute;
  background: transparent;
  border: 0;
  cursor: pointer;
}
.enter-hotspot {
  left: 50%;
  top: 62%;
  width: 20%;
  height: 28%;
}
.sign {
  position: absolute;
  right: 6%;
  top: 30%;
  width: 24%;
  opacity: 0;
}
.sign:focus-within {
  opacity: 1;
}


.hotspot:hover,.hotspot:focus-visible{box-shadow:0 0 0 4px rgba(255,201,138,.9),0 0 28px rgba(255,201,138,.8);outline:none}
.hotspot:active{box-shadow:0 0 0 6px rgba(255,201,138,1)}
@keyframes breathe{0%,100%{box-shadow:0 0 0 0 rgba(255,201,138,0)}50%{box-shadow:0 0 0 5px rgba(255,170,60,.9),0 0 36px rgba(255,170,60,.95)}}
</style>
