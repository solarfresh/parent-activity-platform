<script setup lang="ts">
import ZhuyinText from "@/components/molecules/track/ZhuyinText.vue";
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
  speaker: undefined,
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
    <span v-if="speaker" class="speech-bubble__speaker">{{ speaker }}</span>
    <span class="speech-bubble__text">{{ text }}</span>
    <span v-if="zhuyin" class="speech-bubble__zhuyin"
      ><ZhuyinText :text="zhuyin"
    /></span>
  </button>
</template>

<style scoped>
.speech-bubble {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  max-width: 86%;
  padding: 14px 20px 16px;
  border: 4px solid #3d2c29;
  border-radius: 24px;
  background: #fffdf7;
  box-shadow: 0 6px 0 rgba(61, 44, 41, 0.25);
  color: #3d2c29;
  text-align: left;
  cursor: pointer;
  animation: speech-bubble-in var(--controls-bubble-duration) ease;
}
.speech-bubble::before,
.speech-bubble::after {
  content: "";
  position: absolute;
  bottom: -18px;
  border: 10px solid transparent;
}
.speech-bubble::before { border-top: 15px solid #3d2c29; }
.speech-bubble::after { bottom: -11px; border-top: 13px solid #fffdf7; }
.speech-bubble.tail-left::before { left: 42px; }
.speech-bubble.tail-left::after { left: 43px; }
.speech-bubble.tail-right::before { right: 42px; }
.speech-bubble.tail-right::after { right: 43px; }
.speech-bubble__speaker {
  display: inline-block;
  padding: 2px 12px;
  border: 3px solid #3d2c29;
  border-radius: 999px;
  background: #e83e6b;
  color: #fff;
  font-size: 0.85rem;
  font-weight: 900;
  line-height: 1.35;
}
.speech-bubble.tail-right .speech-bubble__speaker { background: #8e44ad; }
.speech-bubble__text {
  font-size: clamp(1.2rem, 3.4vw, 1.7rem);
  font-weight: 900;
  line-height: 1.35;
}
.speech-bubble__zhuyin {
  font-size: 1rem;
  font-weight: 800;
  color: #1f8a4c;
  letter-spacing: 0.08em;
}
@keyframes speech-bubble-in {
  from { opacity: 0; transform: translateY(6px) scale(0.97); }
  to { opacity: 1; transform: none; }
}
</style>
