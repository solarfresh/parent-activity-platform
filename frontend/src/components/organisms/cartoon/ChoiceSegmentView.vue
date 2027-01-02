<script setup lang="ts">
import CapsuleButton from "@/components/molecules/controls/CapsuleButton.vue";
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
 *  the segment data carries a panel title. The round
 *  controls (重聽 / 再來一回合 / 繼續) appear only when the
 *  assembly's round state says so, through the show* props. */
defineProps<{
  candidates: ChoiceCandidate[];
  panelOpen: boolean;
  panelTitle: string | null;
  canReshuffle: boolean;
  reshuffleDisabled: boolean;
  /** Round segments (US-069 S4 T08): the replay button
   *  shows while a round is waiting for its pick, and the
   *  another-round / continue pair once it is answered. The
   *  view only reports the taps; what a round is lives in
   *  the choice module. */
  showReplay?: boolean;
  showRoundChoices?: boolean;
  controlsDisabled?: boolean;
}>();

const emit = defineEmits<{
  reshuffle: [];
  openPanel: [];
  closePanel: [];
  parentPick: [optionId: string];
  replayRound: [];
  nextRound: [];
  finishRound: [];
}>();
</script>

<template>
  <div class="layered-pick-bar">
    <CapsuleButton
      v-if="showReplay"
      :disabled="controlsDisabled"
      @click="emit('replayRound')"
    >
      重聽
    </CapsuleButton>
    <CapsuleButton
      v-if="showRoundChoices"
      :disabled="controlsDisabled"
      @click="emit('nextRound')"
    >
      再來一回合
    </CapsuleButton>
    <CapsuleButton
      v-if="showRoundChoices"
      :disabled="controlsDisabled"
      @click="emit('finishRound')"
    >
      繼續
    </CapsuleButton>
    <CapsuleButton
      v-if="canReshuffle"
      :disabled="reshuffleDisabled"
      @click="emit('reshuffle')"
    >
      換一批
    </CapsuleButton>
    <CapsuleButton v-if="panelTitle" @click="emit('openPanel')">
      家長指定
    </CapsuleButton>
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
          <span class="layered-parent-text">{{ candidate.text }}</span>
          <span class="layered-parent-name">{{ candidate.name }}</span>
        </button>
      </div>
      <CapsuleButton @click="emit('closePanel')">關閉</CapsuleButton>
    </div>
  </div>
</template>

<style scoped>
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
  color: #5b3a22;
  cursor: pointer;
}

/* The panel is a text surface (US-105): the parent picks by
   the option's display text, so the text leads large and the
   name follows as a small label. Pictures stay on the stage. */
.layered-parent-text {
  font-size: 1.7rem;
  font-weight: 700;
  line-height: 1.15;
}

.layered-parent-name {
  font-size: 0.8rem;
  font-weight: 400;
  color: #8a6a4d;
}

.layered-parent-candidate:hover {
  background: #c65d3a;
  color: #fff8ec;
}
</style>
