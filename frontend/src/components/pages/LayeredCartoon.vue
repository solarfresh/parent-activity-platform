<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import {
  characterPosePictures,
  layerBackgrounds,
  layerPictures,
} from "@/components/organisms/scene/layerPictures";
import { useSpeech } from "@/composables/useSpeech";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";
import { zhuyinSymbolByCardKey, zhuyinSymbols } from "@/constants/zhuyinSymbols";
import { planZhuyinBatches } from "@/services/zhuyinBatches";
import type {
  ChoiceSegment,
  ScriptData,
  ScriptScene,
  ScriptSegment,
} from "@/interfaces/flow";
import { characterKeys as characterIds } from "@/constants/vocabularyKeys";

import buztoLetsPickUp from "@/assets/audio/buzto/courtyard-lets-pick-up.mp3";
import mimiNoMoreCards from "@/assets/audio/mimi/courtyard-no-more-cards.mp3";
import mimiMagicCards from "@/assets/audio/mimi/courtyard-magic-cards.mp3";
import mimiMeetCard from "@/assets/audio/mimi/courtyard-meet-card.mp3";
import mimiWindScattered from "@/assets/audio/mimi/courtyard-wind-scattered.mp3";

/**
 * Layered player (US-069, brief option B): plays a script whose
 * scenes are raster layers — background image, character pose
 * images, picture layers — while segments still drive lines and
 * flow from the script data, so layered situations stay shareable
 * content like the component player's.
 *
 * The child's tap decides where the story goes (the platform's
 * first principle): choice segments record the picked option
 * under recordAs and follow that option's own next, exactly like
 * the component player. Line segments hand over to the next
 * speaker automatically inside a scene; crossing into another
 * scene waits for the continue button, so a scene change is
 * always the child's (or co-viewing parent's) act.
 *
 * Unknown background, pose or picture ids are script errors and
 * surface as a load error naming the id; there is no fallback
 * image (owner rule: fallbacks hide problems).
 */
const props = defineProps<{ script: ScriptData }>();
const emit = defineEmits<{ backToMap: []; replay: [] }>();

const lineAudio: Record<string, string> = {
  "mimi-courtyard-wind-scattered": mimiWindScattered,
  "buzto-courtyard-lets-pick-up": buztoLetsPickUp,
  "mimi-courtyard-meet-card": mimiMeetCard,
  "mimi-courtyard-magic-cards": mimiMagicCards,
  "mimi-courtyard-no-more-cards": mimiNoMoreCards,
};

const speakerNames: Record<string, string> = {
  [characterIds.rabbit]: "巴茲兔",
  [characterIds.cat]: "咪咪",
  [characterIds.mother]: "兔媽媽",
  [characterIds.bear]: "小熊",
};

interface Located {
  scene: ScriptScene;
  segment: ScriptSegment;
}

const located = computed<Map<string, Located>>(() => {
  const map = new Map<string, Located>();
  for (const scene of props.script.scenes) {
    for (const segment of scene.segments) {
      map.set(segment.id, { scene, segment });
    }
  }
  return map;
});

const layerError = computed<string | null>(() => {
  for (const scene of props.script.scenes) {
    if (!layerBackgrounds[vocabularyKeyOrSelf(scene.backgroundId)]) {
      return `未登記的圖層背景：${scene.backgroundId}`;
    }
    for (const layer of scene.layers ?? []) {
      if (layer.kind === "character") {
        if (!characterPosePictures[vocabularyKeyOrSelf(layer.id)]?.[layer.pose ?? ""]) {
          return `未登記的角色姿勢：${layer.id}／${layer.pose ?? ""}`;
        }
      } else if (!layerPictures[vocabularyKeyOrSelf(layer.id)]) {
        return `未登記的圖層圖片：${layer.id}`;
      }
    }
    for (const segment of scene.segments) {
      if (segment.type === "choice") {
        for (const option of segment.options) {
          if (!layerPictures[vocabularyKeyOrSelf(option.pictureId)]) {
            return `未登記的選項圖片：${option.pictureId}`;
          }
          if (
            !(scene.layers ?? []).some(
              (layer) => layer.id === option.pictureId,
            )
          ) {
            return `選項圖片不在場景圖層中：${option.pictureId}`;
          }
        }
      }
    }
  }
  return null;
});

const speech = useSpeech();
const currentId = ref(props.script.start);
const current = computed<Located | null>(
  () => located.value.get(currentId.value) ?? null,
);
const lineDone = ref(false);
const records = ref<Record<string, string>>({});
const pickedPictureId = ref<string | null>(null);
const message = ref<string | null>(null);
const parentListOpen = ref(false);
const batchIndex = ref(0);
const cardsSettled = ref(false);
let settleTimer: ReturnType<typeof setTimeout> | undefined;

const segmentText = computed<string>(() => {
  const segment = current.value?.segment;
  if (!segment) return "";
  if (segment.type === "choice") return segment.prompt;
  if (segment.type === "line" || segment.type === "ending") return segment.text;
  return "";
});
const bubbleText = computed(() => message.value ?? segmentText.value);
const bubbleSpeaker = computed(() => {
  const segment = current.value?.segment;
  if (!segment || !("speaker" in segment)) return "";
  return speakerNames[vocabularyKeyOrSelf(segment.speaker)] ?? "";
});

/** Card layers of the current scene that are choice options. */
const optionLayers = computed(() => {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return [];
  const pictureIds = new Set(item.segment.options.map((o) => o.pictureId));
  return (item.scene.layers ?? []).filter((layer) =>
    pictureIds.has(layer.id),
  );
});

const batches = computed(() => {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return [];
  const optionByCardKey = new Map(
    item.segment.options.map((o) => [vocabularyKeyOrSelf(o.pictureId), o]),
  );
  const symbols = item.segment.options
    .map((o) => zhuyinSymbolByCardKey.get(vocabularyKeyOrSelf(o.pictureId)))
    .filter((symbol) => symbol !== undefined);
  return planZhuyinBatches(symbols).map((batch) =>
    batch
      .map((symbol) => optionByCardKey.get(symbol.cardKey!))
      .filter((option) => option !== undefined),
  );
});

/** Every option picture id in the script's choice segments, so
 *  the picked ending can hide the unpicked cards. */
const allOptionPictureIds = computed(() => {
  const ids = new Set<string>();
  for (const { segment } of located.value.values()) {
    if (segment.type === "choice") {
      for (const option of segment.options) ids.add(option.pictureId);
    }
  }
  return ids;
});

const visibleOptions = computed(
  () => batches.value[batchIndex.value] ?? [],
);
const isPickedEnding = computed(
  () => current.value?.segment.type === "ending" && pickedPictureId.value,
);

const showContinue = computed(() => {
  const item = current.value;
  if (!item || item.segment.type !== "line" || !lineDone.value) return false;
  const next =
    typeof item.segment.next === "string"
      ? located.value.get(item.segment.next)
      : undefined;
  return !!next && next.scene.id !== item.scene.id;
});

function layerSrc(layer: NonNullable<ScriptScene["layers"]>[number]): string {
  return layer.kind === "character"
    ? characterPosePictures[vocabularyKeyOrSelf(layer.id)][layer.pose ?? ""].src
    : layerPictures[vocabularyKeyOrSelf(layer.id)].src;
}

function speakSegment() {
  const item = current.value;
  if (!item) return;
  lineDone.value = false;
  message.value = null;
  const segment = item.segment;
  const text = segmentText.value;
  if (!text) {
    lineDone.value = true;
    return;
  }
  const audioKey =
    segment.type === "line" || segment.type === "choice"
      ? segment.audio
      : undefined;
  const url = audioKey ? lineAudio[audioKey] : undefined;
  if (audioKey && !url) {
    console.error(`未登記的台詞音檔：${audioKey}`);
  }
  speakText(text, url, segment);
}

function speakText(
  text: string,
  url: string | undefined,
  segment: ScriptSegment,
) {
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
    // Lines connect by themselves inside a scene: a finished line
    // hands over to the next segment after a short beat. Crossing
    // scenes and choices wait for the child's tap.
    if (segment.type === "line") {
      const next =
        typeof segment.next === "string"
          ? located.value.get(segment.next)
          : undefined;
      if (next && next.scene.id === current.value?.scene.id) {
        const from = currentId.value;
        setTimeout(() => {
          if (currentId.value === from) goTo(segment.next as string);
        }, 450);
      }
    }
  };
  void speech
    .speak(url ? { kind: "recording", url } : { kind: "tts", text })
    .then(done)
    .catch(() => {
      lineDone.value = true;
    });
}

function goTo(id: string) {
  if (!located.value.has(id)) {
    console.error(`劇本跳到不存在的段落：${id}`);
    return;
  }
  currentId.value = id;
  batchIndex.value = 0;
  parentListOpen.value = false;
  armCardSettle();
  speakSegment();
}

function armCardSettle() {
  // Entering the pick scene: the characters are already at
  // their new spots; the cards fly in after them and become
  // tappable only once they settle (design revision 2026-12-23:
  // do not crowd the move and the flight into one moment).
  clearTimeout(settleTimer);
  cardsSettled.value = current.value?.segment.type !== "choice";
  if (!cardsSettled.value) {
    settleTimer = setTimeout(() => {
      cardsSettled.value = true;
    }, 950);
  }
}

function pick(optionId: string) {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return;
  const option = item.segment.options.find((o) => o.id === optionId);
  if (!option) return;
  records.value = { ...records.value, [item.segment.recordAs]: option.id };
  pickedPictureId.value = option.pictureId;
  if (typeof option.next === "string") goTo(option.next);
}

function reshuffle() {
  if (batchIndex.value < batches.value.length - 1) {
    batchIndex.value += 1;
    return;
  }
  // No next batch: the cards stay and Mimi says so — the same
  // rule as the mailbox reshuffle running out (US-066/US-069).
  message.value = "沒有其他卡片了，從這幾張挑一張吧！";
  lineDone.value = false;
  const url = lineAudio["mimi-courtyard-no-more-cards"];
  void speech
    .speak({ kind: "recording", url })
    .then(() => {
      lineDone.value = true;
    })
    .catch(() => {
      lineDone.value = true;
    });
}

function parentPick(cardKey: string) {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return;
  const option = item.segment.options.find(
    (o) => vocabularyKeyOrSelf(o.pictureId) === cardKey,
  );
  if (option) pick(option.id);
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
  speakSegment();
}
onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onFirstTap);
  clearTimeout(settleTimer);
});

onMounted(() => {
  armCardSettle();
  speakSegment();
});
</script>

<template>
  <div v-if="layerError" class="layered-error">
    <p>劇本載入失敗：{{ layerError }}</p>
    <button type="button" @click="emit('backToMap')">回地圖</button>
  </div>
  <div v-else-if="current" class="layered-stage">
    <img
      class="layered-bg"
      :src="layerBackgrounds[vocabularyKeyOrSelf(current.scene.backgroundId)].src"
      :alt="layerBackgrounds[vocabularyKeyOrSelf(current.scene.backgroundId)].label"
    />
    <template v-if="isPickedEnding">
      <img
        v-for="(layer, i) in (current.scene.layers ?? []).filter(
          (layer) => !allOptionPictureIds.has(layer.id),
        )"
        :key="`base-${i}`"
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
      <img
        class="layered-layer layered-picked"
        :src="layerPictures[vocabularyKeyOrSelf(pickedPictureId!)].src"
        :alt="layerPictures[vocabularyKeyOrSelf(pickedPictureId!)].label"
        :style="{ left: '50%', top: '44%', height: '58%' }"
      />
    </template>
    <template v-else>
      <template
        v-for="(layer, i) in current.scene.layers ?? []"
        :key="i"
      >
        <button
          v-if="
            current.segment.type === 'choice' &&
            optionLayers.some((o) => o.id === layer.id) &&
            visibleOptions.some((o) => o.pictureId === layer.id)
          "
          type="button"
          class="layered-layer layered-card"
          :disabled="!cardsSettled"
          :style="{
            left: `${layer.x}%`,
            top: `${layer.y}%`,
            height: `${layer.height}%`,
            transform: `translate(-50%, -50%) rotate(${layer.rotation ?? 0}deg)`,
          }"
          @click="
            pick(
              (current.segment as ChoiceSegment).options.find(
                (o) => o.pictureId === layer.id,
              )!.id,
            )
          "
        >
          <img :src="layerSrc(layer)" alt="" />
        </button>
        <img
          v-else-if="
            !(
              current.segment.type === 'choice' &&
              optionLayers.some((o) => o.id === layer.id)
            )
          "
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
      </template>
    </template>
    <SpeechBubble
      v-if="bubbleText"
      class="layered-bubble"
      :class="{ 'layered-bubble--choice': current.segment.type === 'choice' }"
      :text="bubbleText"
      :speaker="bubbleSpeaker"
      tail="left"
      :visible="true"
      @replay="speakSegment"
    />
    <button type="button" class="layered-map capsule" @click="emit('backToMap')">
      回地圖
    </button>
    <div v-if="current.segment.type === 'choice'" class="layered-pick-bar">
      <button type="button" class="capsule" @click="reshuffle">換一批</button>
      <button type="button" class="capsule" @click="parentListOpen = true">
        家長指定
      </button>
    </div>
    <div v-if="showContinue" class="layered-end">
      <button
        type="button"
        class="capsule"
        @click="goTo((current.segment as { next: string }).next)"
      >
        繼續
      </button>
    </div>
    <div v-if="current.segment.type === 'ending'" class="layered-end">
      <button type="button" class="capsule" @click="emit('replay')">重播</button>
    </div>
    <div v-if="parentListOpen" class="layered-parent-list">
      <div class="layered-parent-panel">
        <p class="layered-parent-title">家長指定：點一個注音符號</p>
        <div class="layered-parent-grid">
          <template v-for="symbol in zhuyinSymbols" :key="symbol.glyph">
            <button
              v-if="
                symbol.cardKey &&
                (current.segment as ChoiceSegment).options.some(
                  (o) => vocabularyKeyOrSelf(o.pictureId) === symbol.cardKey,
                )
              "
              type="button"
              class="layered-parent-glyph"
              @click="parentPick(symbol.cardKey)"
            >
              {{ symbol.glyph }}
            </button>
            <span v-else class="layered-parent-glyph">{{ symbol.glyph }}</span>
          </template>
        </div>
        <button
          type="button"
          class="capsule"
          @click="parentListOpen = false"
        >
          關閉
        </button>
      </div>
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

.layered-card {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}

.layered-card img {
  height: 100%;
  width: auto;
  display: block;
}

.layered-card {
  animation: layered-card-in 0.55s ease-out backwards;
}

.layered-card:disabled {
  cursor: default;
}

@keyframes layered-card-in {
  from {
    opacity: 0;
    margin-top: -6%;
    scale: 0.6;
  }
  to {
    opacity: 1;
    margin-top: 0;
    scale: 1;
  }
}

.layered-picked {
  transform: translate(-50%, -50%);
}

.layered-bubble {
  position: absolute;
  left: 30%;
  top: 1%;
  max-width: 28%;
  transform: scale(0.85);
  transform-origin: top left;
}

.layered-bubble--choice {
  left: 50%;
  top: 3%;
  /* Wide enough for the pick prompt on one line: at the base
     28% the prompt wrapped to two lines and the taller bubble
     covered the middle card's top (owner play feedback). The
     cards sit lower (tighter spread, y 42), so the bubble can
     rest at 3% without floating to the very top. */
  max-width: 46%;
  transform: translateX(-50%) scale(0.85);
  transform-origin: top center;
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

.layered-pick-bar {
  position: absolute;
  left: 50%;
  bottom: 4%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.6rem;
}

.layered-end {
  position: absolute;
  right: 4%;
  bottom: 5%;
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

.layered-error {
  padding: 2rem;
  text-align: center;
}
</style>
