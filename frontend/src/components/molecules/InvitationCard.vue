<script setup lang="ts">
import { computed } from "vue";

import cardPicture from "@/assets/school/invitation-card.webp";
import {
  propPictureFor,
  senderPictureFor,
} from "@/components/organisms/map/invitationCardPictures";
import type { LearningSituationSummary } from "@/interfaces/map";

/**
 * One invitation card (US-066 T05): the generic decorated card
 * face with the invitation text as HTML on top, the sender at
 * the bottom left and the representative prop large at the
 * bottom right — the prop is the main subject, the sender must
 * not crowd it out. Situation name and learning goal sit in the
 * corner as small text for the parent. A sender or prop without
 * registered artwork simply leaves that layer out; the card
 * itself never disappears.
 */
const props = defineProps<{ situation: LearningSituationSummary }>();

const emit = defineEmits<{ select: [situation: LearningSituationSummary] }>();

const senderPicture = computed(() => senderPictureFor(props.situation.senderId));
const propPicture = computed(() =>
  propPictureFor(props.situation.representativePropId),
);
</script>

<template>
  <button
    type="button"
    class="invitation-card"
    :aria-label="situation.invitationText || situation.name"
    @click="emit('select', situation)"
  >
    <img class="card-face" :src="cardPicture" alt="" />
    <span v-if="situation.learningGoal" class="goal-title">
      {{ situation.learningGoal }}
    </span>
    <span class="invitation-text">{{ situation.invitationText }}</span>
    <img v-if="senderPicture" class="sender" :src="senderPicture" alt="" />
    <img v-if="propPicture" class="prop" :src="propPicture" alt="" />
    <span class="corner">{{ situation.name }}</span>
  </button>
</template>

<style scoped>
.invitation-card {
  position: relative;
  display: block;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  aspect-ratio: 1347 / 1670;
  container-type: inline-size;
}

.card-face {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.goal-title {
  position: absolute;
  top: 8%;
  left: 12%;
  right: 12%;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: 9cqw;
  letter-spacing: 0.18em;
  color: #c65d3a;
  text-align: center;
}

.invitation-text {
  position: absolute;
  top: 20%;
  left: 12%;
  right: 12%;
  font-family: var(--font-display);
  font-weight: 700;
  font-size: 8cqw;
  line-height: 1.5;
  color: #5b3a22;
  text-align: center;
}

.sender {
  position: absolute;
  left: 5%;
  bottom: 6%;
  height: 34%;
  width: auto;
}

.prop {
  position: absolute;
  right: 4%;
  bottom: 6%;
  height: 44%;
  width: auto;
}

.corner {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 4%;
  font-size: 6.5cqw;
  color: #8a6a4f;
  text-align: center;
}
</style>
