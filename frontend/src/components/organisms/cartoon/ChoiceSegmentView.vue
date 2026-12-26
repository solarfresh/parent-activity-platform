<script setup lang="ts">
import type { ChoiceCandidate } from "@/interfaces/flow";

/** Choice segment controls (US-080 T04, generalized in
 *  T07b): the pick bar (reshuffle / parent designate) and
 *  the parent panel that lists every candidate for a direct
 *  pick. Presentation only — the choice state and handlers
 *  live in useChoiceSegment; the option cards themselves
 *  stay in the player's layer loop, because a card's
 *  stacking order is its scene layer's order. The view
 *  renders the candidates the module hands it and reports
 *  option ids back; it knows nothing about any one script's
 *  content. 換一批 appears only when the segment's batching
 *  strategy deals batches, and the parent panel only when
 *  the segment data carries a panel title. */
defineProps<{
  candidates: ChoiceCandidate[];
  panelOpen: boolean;
  panelTitle: string | null;
  canReshuffle: boolean;
  reshuffleDisabled: boolean;
}>();

const emit = defineEmits<{
  reshuffle: [];
  openPanel: [];
  closePanel: [];
  parentPick: [optionId: string];
}>();
</script>

<template>
  <div class="layered-pick-bar">
    <button
      v-if="canReshuffle"
      type="button"
      class="choice-capsule"
      :disabled="reshuffleDisabled"
      @click="emit('reshuffle')"
    >
      換一批
    </button>
    <button
      v-if="panelTitle"
      type="button"
      class="choice-capsule"
      @click="emit('openPanel')"
    >
      家長指定
    </button>
  </div>
  <div v-if="panelOpen && panelTitle" class="layered-parent-list">
    <div class="layered-parent-panel">
      <p class="layered-parent-title">{{ panelTitle }}</p>
      <div class="layered-parent-grid">
        <button
          v-for="candidate in candidates"
          :key="candidate.optionId"
          type="button"
          class="layered-parent-candidate"
          @click="emit('parentPick', candidate.optionId)"
        >
          <img :src="candidate.pictureUrl" :alt="candidate.name" />
          <span>{{ candidate.name }}</span>
        </button>
      </div>
      <button type="button" class="choice-capsule" @click="emit('closePanel')">
        關閉
      </button>
    </div>
  </div>
</template>

<style scoped>
/* The player's .capsule style is scoped to the player
   component and cannot reach into this one, so the module
   carries the same capsule spec under its own class. */
.choice-capsule {
  border: 2px solid #5b3a22;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  border-radius: 999px;
  padding: 0.45rem 1.1rem;
  font-weight: 700;
  cursor: pointer;
}

.choice-capsule:hover {
  background: #c65d3a;
  color: #fff8ec;
}

.layered-pick-bar {
  position: absolute;
  left: 50%;
  bottom: 4%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.6rem;
}

.layered-parent-list {
  position: absolute;
  inset: 0;
  background: rgba(59, 42, 32, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
}

.layered-parent-panel {
  background: #fff8ec;
  border-radius: 1rem;
  padding: 1rem 1.2rem;
  max-width: 70%;
  max-height: 86%;
  overflow-y: auto;
  text-align: center;
}

.layered-parent-title {
  margin: 0 0 0.6rem;
  font-weight: 700;
  color: #5b3a22;
}

.layered-parent-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.4rem;
  margin-bottom: 0.8rem;
}

.layered-parent-candidate {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  background: none;
  border: none;
  border-radius: 0.5rem;
  padding: 0.3rem;
  font-size: 0.95rem;
  font-weight: 700;
  color: #5b3a22;
  cursor: pointer;
}

.layered-parent-candidate img {
  width: 100%;
  border-radius: 0.4rem;
}

.layered-parent-candidate:hover {
  background: #c65d3a;
  color: #fff8ec;
}
</style>
