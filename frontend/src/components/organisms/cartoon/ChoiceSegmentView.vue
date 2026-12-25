<script setup lang="ts">
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";
import { zhuyinSymbols } from "@/constants/zhuyinSymbols";
import type { ChoiceSegment } from "@/interfaces/flow";

/** Choice segment controls (US-080 T04): the pick bar
 *  (reshuffle / parent designate) and the parent panel that
 *  lists every option for a direct pick. Presentation only —
 *  the choice state and handlers live in useChoiceSegment;
 *  the option cards themselves stay in the player's layer
 *  loop, because a card's stacking order is its scene
 *  layer's order. */
defineProps<{
  options: ChoiceSegment["options"];
  panelOpen: boolean;
  reshuffleDisabled: boolean;
}>();

const emit = defineEmits<{
  reshuffle: [];
  openPanel: [];
  closePanel: [];
  parentPick: [cardKey: string];
}>();
</script>

<template>
  <div class="layered-pick-bar">
    <button
      type="button"
      class="choice-capsule"
      :disabled="reshuffleDisabled"
      @click="emit('reshuffle')"
    >
      換一批
    </button>
    <button type="button" class="choice-capsule" @click="emit('openPanel')">
      家長指定
    </button>
  </div>
  <div v-if="panelOpen" class="layered-parent-list">
    <div class="layered-parent-panel">
      <p class="layered-parent-title">家長指定：點一個注音符號</p>
      <div class="layered-parent-grid">
        <template v-for="symbol in zhuyinSymbols" :key="symbol.glyph">
          <button
            v-if="
              symbol.cardKey &&
              options.some(
                (o) => vocabularyKeyOrSelf(o.pictureId) === symbol.cardKey,
              )
            "
            type="button"
            class="layered-parent-glyph"
            @click="emit('parentPick', symbol.cardKey)"
          >
            {{ symbol.glyph }}
          </button>
          <span v-else class="layered-parent-glyph">{{ symbol.glyph }}</span>
        </template>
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
  text-align: center;
}

.layered-parent-title {
  margin: 0 0 0.6rem;
  font-weight: 700;
  color: #5b3a22;
}

.layered-parent-grid {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 0.3rem;
  margin-bottom: 0.8rem;
}

.layered-parent-glyph {
  font-size: 1.3rem;
  line-height: 1.4;
  color: #5b3a22;
  background: none;
  border: none;
  padding: 0.15rem;
}

button.layered-parent-glyph {
  cursor: pointer;
  border-radius: 0.5rem;
  font-weight: 700;
}

button.layered-parent-glyph:hover {
  background: #c65d3a;
  color: #fff8ec;
}
</style>
