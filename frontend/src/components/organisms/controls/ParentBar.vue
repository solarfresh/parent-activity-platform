<script setup lang="ts">
/**
 * Parent bar (R5): the co-viewing parent's controls, kept apart
 * from the child's picture options — progress dots with the
 * scene's step label, a sound toggle, restart, and (F5) the
 * fullscreen toggle for the player container. State comes in
 * as props and presses go out as events; what restart, muting,
 * or fullscreen does is the assembly page's decision. When the
 * browser has no Fullscreen API the button is disabled with an
 * explanatory label instead of silently doing nothing.
 */
defineProps<{
  /** Step label declared by the current scene, when present. */
  stepLabel?: string;
  /** Index of the current scene within the situation. */
  sceneIndex: number;
  /** Total scenes in the situation (progress dot count). */
  sceneCount: number;
  soundOn: boolean;
  /** True while the player container is fullscreen (F5). */
  fullscreen: boolean;
  /** False where the Fullscreen API is unavailable (F5). */
  fullscreenSupported: boolean;
}>();

const emit = defineEmits<{
  toggleSound: [];
  restart: [];
  toggleFullscreen: [];
}>();
</script>

<template>
  <div class="parent-bar">
    <div class="parent-bar__progress" aria-hidden="true">
      <span
        v-for="i in sceneCount"
        :key="i"
        class="parent-bar__dot"
        :class="{ 'is-done': i - 1 < sceneIndex, 'is-now': i - 1 === sceneIndex }"
      />
    </div>
    <span v-if="stepLabel" class="parent-bar__label">{{ stepLabel }}</span>
    <span class="parent-bar__spacer" />
    <button
      type="button"
      class="parent-bar__button"
      :aria-pressed="!soundOn"
      @click="emit('toggleSound')"
    >
      {{ soundOn ? "🔊 聲音開" : "🔇 聲音關" }}
    </button>
    <button type="button" class="parent-bar__button" @click="emit('restart')">
      🔁 重新開始
    </button>
    <button
      type="button"
      class="parent-bar__button"
      :aria-pressed="fullscreen"
      :disabled="!fullscreenSupported"
      :title="fullscreenSupported ? undefined : '這個瀏覽器不支援全螢幕'"
      @click="emit('toggleFullscreen')"
    >
      {{
        fullscreenSupported
          ? fullscreen
            ? "🗗 離開全螢幕"
            : "⛶ 全螢幕"
          : "⛶ 全螢幕不支援"
      }}
    </button>
  </div>
</template>

<style scoped>
.parent-bar {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  pointer-events: none;
}
.parent-bar__progress {
  display: flex;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.85);
  box-shadow: 0 2px 10px rgba(60, 48, 24, 0.18);
}
.parent-bar__dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(91, 74, 58, 0.25);
}
.parent-bar__dot.is-done {
  background: #ff8fb5;
}
.parent-bar__dot.is-now {
  background: #ffd93b;
  box-shadow: 0 0 0 3px rgba(255, 217, 59, 0.45);
}
.parent-bar__label {
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.85);
  font-size: 15px;
  font-weight: 700;
  color: #5b4a3a;
}
.parent-bar__spacer {
  flex: 1;
}
.parent-bar__button {
  pointer-events: auto;
  padding: 8px 14px;
  border: 3px solid #3d2c29;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.92);
  box-shadow: 0 3px 0 #3d2c29;
  font-size: 15px;
  font-weight: 800;
  color: #3d2c29;
  cursor: pointer;
}
.parent-bar__button:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #3d2c29;
}
.parent-bar__button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
