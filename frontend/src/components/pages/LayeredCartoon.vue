<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import {
  characterPosePictures,
  layerBackgrounds,
  layerPictures,
} from "@/components/organisms/scene/layerPictures";
import { useSpeech } from "@/composables/useSpeech";
import type { LineSegment, ScriptData, ScriptScene } from "@/interfaces/flow";
import { characterIds } from "@/vocabularyIds";

import buztoS1 from "@/assets/audio/buzto/us069-s1.mp3";
import mimiS1 from "@/assets/audio/mimi/us069-s1.mp3";

/**
 * Layered player (US-069, brief option B): plays a script whose
 * scenes are raster layers — background image, character pose
 * images, picture layers — while segments still drive lines and
 * flow from the script data, so layered situations stay shareable
 * content like the component player's. Scope so far: line
 * segments in one chain; a new segment type is added here when a
 * scene first needs it, not ahead of need.
 *
 * Unknown background, pose or picture ids are script errors and
 * surface as a load error naming the id; there is no fallback
 * image (owner rule: fallbacks hide problems).
 */
const props = defineProps<{ script: ScriptData }>();
const emit = defineEmits<{ backToMap: []; replay: [] }>();

const lineAudio: Record<string, string> = {
  "mimi-us069-s1": mimiS1,
  "buzto-us069-s1": buztoS1,
};

const speakerNames: Record<string, string> = {
  [characterIds.rabbit]: "巴茲兔",
  [characterIds.cat]: "咪咪",
  [characterIds.mother]: "兔媽媽",
  [characterIds.bear]: "小熊",
};

interface ChainItem {
  scene: ScriptScene;
  segment: LineSegment;
}

const chain = computed<ChainItem[]>(() => {
  const byId = new Map<string, ChainItem>();
  for (const scene of props.script.scenes) {
    for (const segment of scene.segments) {
      if (segment.type === "line") byId.set(segment.id, { scene, segment });
    }
  }
  const items: ChainItem[] = [];
  let id: string | null = props.script.start;
  const guard = new Set<string>();
  while (id && byId.has(id) && !guard.has(id)) {
    guard.add(id);
    const item: ChainItem = byId.get(id)!;
    items.push(item);
    id = typeof item.segment.next === "string" ? item.segment.next : null;
  }
  return items;
});

const layerError = computed<string | null>(() => {
  for (const scene of props.script.scenes) {
    if (!layerBackgrounds[scene.backgroundId]) {
      return `未登記的圖層背景：${scene.backgroundId}`;
    }
    for (const layer of scene.layers ?? []) {
      if (layer.kind === "character") {
        if (!characterPosePictures[layer.id]?.[layer.pose ?? ""]) {
          return `未登記的角色姿勢：${layer.id}／${layer.pose ?? ""}`;
        }
      } else if (!layerPictures[layer.id]) {
        return `未登記的圖層圖片：${layer.id}`;
      }
    }
  }
  return null;
});

const speech = useSpeech();
const index = ref(0);
const lineDone = ref(false);
const current = computed(() => chain.value[index.value] ?? null);
const isLast = computed(() => index.value >= chain.value.length - 1);
const ended = computed(() => lineDone.value && isLast.value);

function layerSrc(layer: NonNullable<ScriptScene["layers"]>[number]): string {
  return layer.kind === "character"
    ? characterPosePictures[layer.id][layer.pose ?? ""].src
    : layerPictures[layer.id].src;
}

function speakCurrent() {
  const item = current.value;
  if (!item) return;
  lineDone.value = false;
  const url = item.segment.audio ? lineAudio[item.segment.audio] : undefined;
  // A blocked or failed line still unlocks advance: autoplay
  // policies can refuse audio before any tap, and the child must
  // never be stuck on a line they cannot hear (the bubble replays
  // on tap).
  const done = (finished: boolean) => {
    lineDone.value = true;
    if (!finished) {
      armTapReplay();
      return;
    }
    // Lines connect by themselves: a finished line hands over
    // to the next speaker after a short beat. Only the last
    // line waits for the continue button (the next scene).
    if (!isLast.value) {
      setTimeout(() => {
        if (current.value === item) advance();
      }, 450);
    }
  };
  if (item.segment.audio && !url) {
    console.error(`未登記的台詞音檔：${item.segment.audio}`);
  }
  void speech
    .speak(
      url
        ? { kind: "recording", url }
        : { kind: "tts", text: item.segment.text },
    )
    .then(done)
    .catch(() => {
      lineDone.value = true;
    });
}

function advance() {
  if (ended.value) return;
  if (isLast.value) return;
  index.value += 1;
  speakCurrent();
}

/** Autoplay can refuse the line before the first tap; the first
 *  tap anywhere then plays the current line once. */
let tapArmed = false;
function armTapReplay() {
  if (tapArmed) return;
  tapArmed = true;
  window.addEventListener("pointerdown", onFirstTap, { once: true });
}
function onFirstTap() {
  tapArmed = false;
  speakCurrent();
}
onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onFirstTap);
});

onMounted(speakCurrent);
</script>

<template>
  <div v-if="layerError" class="layered-error">
    <p>劇本載入失敗：{{ layerError }}</p>
    <button type="button" @click="emit('backToMap')">回地圖</button>
  </div>
  <div v-else-if="current" class="layered-stage">
    <img
      class="layered-bg"
      :src="layerBackgrounds[current.scene.backgroundId].src"
      :alt="layerBackgrounds[current.scene.backgroundId].label"
    />
    <img
      v-for="(layer, i) in current.scene.layers ?? []"
      :key="i"
      class="layered-layer"
      :src="layerSrc(layer)"
      alt=""
      :style="{
        left: `${layer.x}%`,
        top: `${layer.y}%`,
        height: `${layer.height}%`,
        transform: `translate(-50%, -50%) rotate(${layer.rotation ?? 0}deg)`,
      }"
    />
    <SpeechBubble
      class="layered-bubble"
      :text="current.segment.text"
      :speaker="speakerNames[current.segment.speaker] ?? ''"
      tail="left"
      :visible="true"
      @replay="speakCurrent"
    />
    <button type="button" class="layered-map capsule" @click="emit('backToMap')">
      回地圖
    </button>
    <button
      v-if="lineDone && !isLast"
      type="button"
      class="layered-next capsule"
      @click="advance"
    >
      繼續
    </button>
    <div v-if="ended" class="layered-end">
      <button type="button" class="capsule" @click="emit('replay')">重播</button>
      <button type="button" class="capsule" @click="emit('backToMap')">
        回地圖
      </button>
    </div>
  </div>
</template>

<style scoped>
.layered-stage {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(100%, calc(100dvh * 16 / 9));
  aspect-ratio: 16 / 9;
  max-height: 100dvh;
  overflow: hidden;
}

.layered-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.layered-layer {
  position: absolute;
  width: auto;
}

.layered-bubble {
  position: absolute;
  left: 30%;
  top: 1%;
  max-width: 28%;
  transform: scale(0.85);
  transform-origin: top left;
}

.layered-stage :deep(.speech-bubble) {
  color: #5b3a22;
}

.capsule {
  border: 2px solid #5b3a22;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  border-radius: 999px;
  padding: 0.45rem 1.1rem;
  font-weight: 700;
  cursor: pointer;
}

.capsule:hover {
  background: #c65d3a;
  color: #fff8ec;
}

.layered-map {
  position: absolute;
  right: 2%;
  top: 3%;
}

.layered-next {
  position: absolute;
  right: 4%;
  bottom: 5%;
  font-size: 1.2rem;
}

.layered-end {
  position: absolute;
  right: 4%;
  bottom: 5%;
  display: flex;
  gap: 0.6rem;
}

.layered-error {
  padding: 2rem;
  text-align: center;
}
</style>
