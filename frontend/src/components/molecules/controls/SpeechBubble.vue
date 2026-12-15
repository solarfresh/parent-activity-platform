<script setup lang="ts">
import type {
  SpeechBubbleEmits,
  SpeechBubbleProps,
} from "@/interfaces/controls";

/**
 * Character speech bubble (T23). Text is for the co-viewing parent;
 * the child hears the voice line. The bubble is tappable and emits
 * "replay" (decision 2026-12-15) so the flow can repeat the line —
 * no separate speaker button. The tail points toward the speaker.
 */
withDefaults(defineProps<SpeechBubbleProps>(), {
  zhuyin: undefined,
  tail: "left",
  visible: true,
});
const emit = defineEmits<SpeechBubbleEmits>();
</script>

<template>
  <button
    v-if="visible"
    type="button"
    class="speech-bubble"
    :class="`tail-${tail}`"
    :aria-label="text"
    @click="emit('replay')"
  >
    <span class="speech-bubble__text">{{ text }}</span>
    <span v-if="zhuyin" class="speech-bubble__zhuyin">{{ zhuyin }}</span>
  </button>
</template>

<style scoped>
.speech-bubble {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-width: 80%;
  padding: 12px 18px;
  border: none;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.95);
  color: #333;
  text-align: left;
  cursor: pointer;
  animation: speech-bubble-in var(--controls-bubble-duration) ease;
}
.speech-bubble::after {
  content: "";
  position: absolute;
  bottom: -10px;
  border: 6px solid transparent;
  border-top: 12px solid rgba(255, 255, 255, 0.95);
}
.speech-bubble.tail-left::after { left: 28px; }
.speech-bubble.tail-right::after { right: 28px; }
.speech-bubble__text {
  font-size: 1.15rem;
  line-height: 1.4;
}
.speech-bubble__zhuyin {
  font-size: 0.95rem;
  color: #2f6f4e;
  letter-spacing: 0.08em;
}
@keyframes speech-bubble-in {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: none; }
}
</style>
