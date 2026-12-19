<script setup lang="ts">
import RabbitCharacter from "@/components/organisms/character/RabbitCharacter.vue";
import KitchenScene from "@/components/organisms/scene/KitchenScene.vue";
import type { TownEmptyStateEmits } from "@/interfaces/map";

/**
 * Town map empty state (US-042, tracker D05-D08): the locations
 * list came back with no places, so instead of a blank map the
 * child waits at the rabbit's home (existing kitchen background
 * and rabbit, no new artwork) while the parent row explains and
 * offers retry. Presentation only — the page owns the query and
 * refetch wiring; voice timing is US-045 and not wired here.
 */
const emit = defineEmits<TownEmptyStateEmits>();
</script>

<template>
  <section class="town-empty-state">
    <KitchenScene class="town-empty-background" mode="warm" />
    <div class="town-empty-child">
      <RabbitCharacter class="town-empty-rabbit" action="idle" />
      <p class="town-empty-child-text">小鎮還在準備</p>
    </div>
    <div class="town-empty-parent">
      <p>小鎮重建中，請稍後再來</p>
      <button type="button" @click="emit('retry')">再試一次</button>
    </div>
  </section>
</template>

<style scoped>
.town-empty-state {
  position: relative;
  min-height: 100%;
  overflow: hidden;
}

.town-empty-background {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.town-empty-child {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 12vh;
}

.town-empty-rabbit {
  width: min(220px, 50vw);
}

.town-empty-child-text {
  margin: 0.5rem 0 0;
  font-size: 1.5rem;
  font-weight: 700;
}

.town-empty-parent {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  margin-top: 2rem;
  padding: 0 1rem 2rem;
}
</style>
