<script setup lang="ts">
import { useRouter } from "vue-router";

import mailboxBody from "@/assets/school/mailbox-body.webp";
import schoolGateBackground from "@/assets/school/school-gate-background.webp";

// School mailbox page (US-066 T07, step 1): page shell only.
// Elements compose one by one on this canvas — mailbox layer,
// Buzto poses, invitation cards, and lines land in later steps,
// aligned to the anchors in assets/school/anchors.ts.
const router = useRouter();

function backToMap() {
  void router.push({ name: "map" });
}
</script>

<template>
  <main class="school-mailbox">
    <img
      class="background"
      :src="schoolGateBackground"
      alt="學校校門口"
    />
    <img class="mailbox" :src="mailboxBody" alt="信箱" />
    <button type="button" class="back-to-map" @click="backToMap">
      回地圖
    </button>
  </main>
</template>

<style scoped>
.school-mailbox {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 100dvh;
  margin: 0 auto;
  overflow: hidden;
}

.background {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mailbox {
  position: absolute;
  /* Anchor: bottom-center at 82% / 84% of the canvas (anchors.ts). */
  left: 82%;
  bottom: 16%;
  height: 48%;
  transform: translateX(-50%);
}

.back-to-map {
  position: absolute;
  top: 1rem;
  right: 1rem;
  padding: 0.5rem 1rem;
  border-radius: 999px;
}
</style>
