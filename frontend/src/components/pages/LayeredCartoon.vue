<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";

import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import { useSpeech } from "@/composables/useSpeech";
import {
  CHOICE_CONSTANTS,
  choiceLoadError,
  useChoiceSegment,
} from "@/composables/cartoon/useChoiceSegment";
import ChoiceSegmentView from "@/components/organisms/cartoon/ChoiceSegmentView.vue";
import {
  useSeekSegment,
  type SeekPlaybackLine,
} from "@/composables/cartoon/useSeekSegment";
import SeekSegmentView from "@/components/organisms/cartoon/SeekSegmentView.vue";
import { catalogHasMedia, catalogKeyOrSelf } from "@/state/catalog";
import { pictureLabel, pictureUrl } from "@/state/mediaPictures";
import { zhuyinSymbolByCardKey } from "@/constants/zhuyinSymbols";
import { lineAudio } from "@/constants/lineAudio";
import { preloadImageUrls } from "@/services/imagePreload";
import type {
  ChoiceSegment,
  ScriptData,
  ScriptScene,
  ScriptSegment,
  SeekSegment,
} from "@/interfaces/flow";
import { characterKeys as characterIds } from "@/constants/catalogKeys";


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
    if (!catalogHasMedia(catalogKeyOrSelf(scene.backgroundId), "image")) {
      return `未登記的圖層背景：${scene.backgroundId}`;
    }
    for (const layer of scene.layers ?? []) {
      if (layer.kind === "character") {
        if (!catalogHasMedia(catalogKeyOrSelf(layer.id), layer.pose ?? "")) {
          return `未登記的角色姿勢：${layer.id}／${layer.pose ?? ""}`;
        }
      } else if (!catalogHasMedia(catalogKeyOrSelf(layer.id), "image")) {
        return `未登記的圖層圖片：${layer.id}`;
      }
    }
    for (const segment of scene.segments) {
      if (segment.type === "choice") {
        for (const option of segment.options) {
          if (!catalogHasMedia(catalogKeyOrSelf(option.pictureId), "image")) {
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
        const loadError = choiceLoadError(segment);
        if (loadError) return loadError;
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

const segmentText = computed<string>(() => {
  const segment = current.value?.segment;
  if (!segment) return "";
  if (segment.type === "choice") return segment.prompt;
  if (segment.type === "line" || segment.type === "ending") return segment.text;
  return "";
});

/** The seek segment's state and handlers live in the seek
 *  module (US-080 T05); the core destructures them below under
 *  their established names. */

/** A choice segment's side line (lead-in, reshuffle or
 *  exhausted line) currently on the bubble; the option cards
 *  stay untappable while one plays. The choice module owns
 *  the lines' sequencing; playback stays here with the
 *  playback head (US-080 T04). */
const transientLine = ref<SeekPlaybackLine | null>(null);

const bubbleText = computed(() => {
  const segment = current.value?.segment;
  if (segment?.type === "seek" && seekLine.value) return seekLine.value.text;
  if (segment?.type === "choice" && transientLine.value) {
    return transientLine.value.text;
  }
  return segmentText.value;
});
const bubbleSpeaker = computed(() => {
  const segment = current.value?.segment;
  if (segment?.type === "choice" && transientLine.value) {
    return (
      speakerNames[catalogKeyOrSelf(transientLine.value.speakerId)] ?? ""
    );
  }
  if (segment?.type === "seek" && seekLine.value) {
    return speakerNames[catalogKeyOrSelf(seekLine.value.speakerId)] ?? "";
  }
  if (!segment || !("speaker" in segment)) return "";
  return speakerNames[catalogKeyOrSelf(segment.speaker)] ?? "";
});

const {
  parentListOpen,
  cardsSettled,
  reshuffleSpeaking,
  visibleOptions,
  optionLayers,
  leadInPending,
  candidates,
  canReshuffle,
  parentPanelTitle,
  dealForCurrent,
  enter: enterChoice,
  leave: leaveChoice,
  pick,
  reshuffle,
  parentPick,
} = useChoiceSegment({
  current: () => current.value,
  playSideLine: (line, after) => playTransientLine(line, after),
  speakPrompt: () => speakSegment(),
  // The choice module's end notice (US-080 T07a): it carries
  // facts only — the core writes the record and computes the
  // continuation from the segment data (a plain next advances;
  // a branch rule is the core's to evaluate, US-089).
  endSegment: ({ recordAs, optionId }) => {
    records.value = { ...records.value, [recordAs]: optionId };
    const segment = current.value?.segment;
    if (segment?.type !== "choice") return;
    const option = segment.options.find((o) => o.id === optionId);
    if (option && typeof option.next === "string") goTo(option.next);
  },
  sideLineActive: () => transientLine.value !== null,
});

// A script that starts on the choice segment deals during
// setup, so the first render already shows the batch; later
// entries deal through the module's enter().
dealForCurrent();

const {
  phase: seekPhase,
  line: seekLine,
  glow: seekGlow,
  found: seekFound,
  swapSpeaking,
  symbol: seekSymbol,
  error: seekError,
  enter: enterSeek,
  leave: leaveSeek,
  tapWrong: tapSeekWrong,
  tapHotspot: tapSeekHotspot,
  replaySymbol: replaySeekSymbol,
  swapCard,
} = useSeekSegment({
  current: () => current.value,
  playLine: (line, after) => playSeekLine(line, after),
  playRecording: (audioKey) => {
    const url = lineAudio[audioKey];
    if (!url) {
      console.error(`未登記的台詞音檔：${audioKey}`);
      return;
    }
    void speech.speak({ kind: "recording", url }).catch(() => {});
  },
  records: () => records.value,
  symbolForOption: (optionId) => {
    for (const { segment: candidate } of located.value.values()) {
      if (candidate.type !== "choice") continue;
      const option = candidate.options.find((o) => o.id === optionId);
      if (option) {
        return (
          zhuyinSymbolByCardKey.get(catalogKeyOrSelf(option.pictureId)) ??
          null
        );
      }
    }
    return null;
  },
  pictureRegistered: (key) => catalogHasMedia(key, "image"),
  // The seek module's end notice (US-080 T07a): it carries
  // facts only — the core clears the named record and returns
  // the flow to the choice segment that recorded it, resolved
  // from the segment data by the core. No choice segment
  // recording under that key is a data error, reported loudly.
  endSegment: ({ clearRecordKey }) => {
    const rest = { ...records.value };
    delete rest[clearRecordKey];
    records.value = rest;
    const target = [...located.value.values()].find(
      ({ segment: candidate }) =>
        candidate.type === "choice" && candidate.recordAs === clearRecordKey,
    );
    if (!target) {
      console.error(
        `找不到記錄「${clearRecordKey}」的選卡段落，無法換一張卡`,
      );
      return;
    }
    goTo(target.segment.id);
  },
});

/** The picture the child picked, derived from the records —
 *  the single source of truth for a pick. The ending segment
 *  presents it; no module keeps a parallel copy. */
const pickedPictureId = computed(() => {
  let pictureId: string | null = null;
  for (const { segment } of located.value.values()) {
    if (segment.type !== "choice") continue;
    const option = segment.options.find(
      (o) => o.id === records.value[segment.recordAs],
    );
    if (option) pictureId = option.pictureId;
  }
  return pictureId;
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
    ? pictureUrl(catalogKeyOrSelf(layer.id), layer.pose ?? "")
    : pictureUrl(catalogKeyOrSelf(layer.id), "image");
}

/** Every line start bumps this. A line that ends as failed
 *  because a NEWER line superseded it (useSpeech cancels the old
 *  recording when a new one starts) must not act on its ending —
 *  neither arm the tap-to-replay recovery nor advance a line
 *  chain: the newer line owns the flow. Only a line that failed
 *  while still current (autoplay refused it) arms the recovery,
 *  and only a line that was not superseded advances its chain. */
let lineGeneration = 0;

function playSeekLine(line: SeekPlaybackLine, after?: () => void) {
  const generation = ++lineGeneration;
  lineDone.value = false;
  const url = line.audioKey ? lineAudio[line.audioKey] : undefined;
  if (line.audioKey && !url) {
    console.error(`未登記的台詞音檔：${line.audioKey}`);
  }
  void speech
    .speak(url ? { kind: "recording", url } : { kind: "tts", text: line.text })
    .then((finished) => {
      lineDone.value = true;
      if (!finished && generation !== lineGeneration) return;
      after?.();
    })
    .catch(() => {
      lineDone.value = true;
      after?.();
    });
}

/** Play a choice segment's side line on the bubble; the line
 *  clears itself when it ends, then `after` runs. A failed line
 *  still advances, for the same reason as speakText. */
function playTransientLine(line: SeekPlaybackLine, after?: () => void) {
  const generation = ++lineGeneration;
  transientLine.value = line;
  lineDone.value = false;
  const url = line.audioKey ? lineAudio[line.audioKey] : undefined;
  if (line.audioKey && !url) {
    console.error(`未登記的台詞音檔：${line.audioKey}`);
  }
  const done = (finished: boolean) => {
    if (!finished && generation !== lineGeneration) {
      // Superseded by a newer line: leave the newer line's
      // bubble alone and do not run this line's follow-up.
      if (transientLine.value === line) transientLine.value = null;
      lineDone.value = true;
      return;
    }
    transientLine.value = null;
    lineDone.value = true;
    after?.();
  };
  void speech
    .speak(url ? { kind: "recording", url } : { kind: "tts", text: line.text })
    .then(done)
    .catch(() => done(true));
}

function speakSegment() {
  const item = current.value;
  if (!item) return;
  lineDone.value = false;
  const segment = item.segment;
  if (segment.type === "seek") {
    // The seek module plays its own line sequence from its
    // enter hook (enterCurrent); the playback head has
    // nothing to speak for a seek segment.
    return;
  }
  if (segment.type === "choice" && leadInPending.value) {
    // The lead-in goes first (the choice module plays it once
    // the cards land); the prompt waits for it to finish.
    return;
  }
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
  const ownerId = currentId.value;
  const generation = ++lineGeneration;
  const done = (finished: boolean) => {
    lineDone.value = true;
    if (!finished) {
      // Arm the tap-to-replay recovery only when this line is
      // still the newest: a line cut off by the reshuffle line
      // starting (or any newer line) was superseded, not
      // blocked, and arming replayed the prompt on the child's
      // next tap — the pick tap (local verification 2026-12-24).
      if (generation === lineGeneration) armTapReplay(ownerId);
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
  disarmTapReplay();
  // A segment change stops the old segment's voice at the
  // boundary: a line left sounding until the next line happens
  // to start is how two scenes' lines overlap (the pick scene's
  // first line starts ~950ms after entry, so a cut-off S1 line
  // could sound well into S2). The cancelled line resolves as
  // failed; the generation guard in speakText keeps it from
  // arming the replay recovery or advancing anything.
  speech.cancel();
  // Leave hook (US-080 T07a): the outgoing segment's module
  // cleans up its in-progress state before the core moves on.
  const outgoing = current.value?.segment;
  if (outgoing?.type === "seek") leaveSeek();
  if (outgoing?.type === "choice") leaveChoice();
  currentId.value = id;
  transientLine.value = null;
  enterCurrent();
  speakSegment();
}

/** Enter hook, single call point (US-080 T07a): goTo and the
 *  initial mount hand the incoming segment to its module here
 *  — choice and seek enter through this one dispatch, the
 *  shape US-090's reaction module will join. */
function enterCurrent() {
  const segment = current.value?.segment;
  if (segment?.type === "choice") enterChoice();
  else if (segment?.type === "seek") enterSeek();
}

/** Bubble tap replay: for a seek segment, replay only the line
 *  currently on the bubble, never restart the whole sequence. */
function replayCurrent() {
  const segment = current.value?.segment;
  if (segment?.type === "choice" && transientLine.value) {
    const line = transientLine.value;
    const url = line.audioKey ? lineAudio[line.audioKey] : undefined;
    void speech
      .speak(
        url ? { kind: "recording", url } : { kind: "tts", text: line.text },
      )
      .catch(() => {});
    return;
  }
  if (segment?.type === "seek" && seekLine.value) {
    const line = seekLine.value;
    const url = line.audioKey ? lineAudio[line.audioKey] : undefined;
    void speech
      .speak(
        url ? { kind: "recording", url } : { kind: "tts", text: line.text },
      )
      .catch(() => {});
    return;
  }
  speakSegment();
}

/** Autoplay can refuse the line before the first tap; the first
 *  tap anywhere then plays the current line once. The arm belongs
 *  to the segment whose line failed: a line cancelled by a fast
 *  navigation (the child picked a card before the prompt finished)
 *  also resolves as failed, and its arm must not survive into the
 *  next segment — it would restart that segment from the top on
 *  the child's next tap (the S3 opening lines replayed on the
 *  first card tap, found in local verification 2026-12-24). */
let tapArmedFor: string | null = null;
function armTapReplay(ownerId: string) {
  if (tapArmedFor !== null) return;
  tapArmedFor = ownerId;
  window.addEventListener("pointerdown", onFirstTap, { once: true });
}
function disarmTapReplay() {
  tapArmedFor = null;
  window.removeEventListener("pointerdown", onFirstTap);
}
function onFirstTap() {
  const armedFor = tapArmedFor;
  tapArmedFor = null;
  if (armedFor !== null && armedFor === currentId.value) {
    speakSegment();
  }
}
onBeforeUnmount(() => {
  window.removeEventListener("pointerdown", onFirstTap);
});

/** Every picture this script can show: scene backgrounds and
 *  layers, plus — for a pick-a-symbol choice — every option's
 *  card and the card artwork the seek segment shows after a
 *  pick. Preloading them at mount means a reshuffle swaps
 *  between cached pictures instead of waiting on cold fetches
 *  batch by batch. Pictures resolve through the catalog media
 *  (US-079); one the catalog does not carry is simply not
 *  preloaded — the load validation has already reported it. */
function scriptPictureUrls(): string[] {
  const urls = new Set<string>();
  const addPicture = (key: string, name: string) => {
    if (catalogHasMedia(key, name)) urls.add(pictureUrl(key, name));
  };
  for (const scene of props.script.scenes) {
    addPicture(catalogKeyOrSelf(scene.backgroundId), "image");
    for (const layer of scene.layers ?? []) {
      if (layer.kind === "character") {
        addPicture(catalogKeyOrSelf(layer.id), layer.pose ?? "");
      } else {
        addPicture(catalogKeyOrSelf(layer.id), "image");
      }
    }
  }
  for (const { segment } of located.value.values()) {
    if (segment.type !== "choice") continue;
    for (const option of segment.options) {
      addPicture(catalogKeyOrSelf(option.pictureId), "image");
      const symbol = zhuyinSymbolByCardKey.get(
        catalogKeyOrSelf(option.pictureId),
      );
      if (symbol?.seek) addPicture(symbol.seek.pictureKey, "image");
    }
  }
  return [...urls];
}

onMounted(() => {
  if (!layerError.value && !seekError.value) {
    preloadImageUrls(scriptPictureUrls());
  }
  enterCurrent();
  speakSegment();
});
</script>

<template>
  <div v-if="layerError || seekError" class="layered-error">
    <p>劇本載入失敗：{{ layerError ?? seekError }}</p>
    <button type="button" @click="emit('backToMap')">回地圖</button>
  </div>
  <div v-else-if="current" class="layered-stage">
    <img
      class="layered-bg"
      :src="pictureUrl(catalogKeyOrSelf(current.scene.backgroundId), 'image')"
      :alt="pictureLabel(catalogKeyOrSelf(current.scene.backgroundId), 'image')"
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
        :src="pictureUrl(catalogKeyOrSelf(pickedPictureId!), 'image')"
        :alt="pictureLabel(catalogKeyOrSelf(pickedPictureId!), 'image')"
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
          :disabled="!cardsSettled || !!transientLine"
          :style="{
            left: `${CHOICE_CONSTANTS.cardSlotX[visibleOptions.findIndex((o) => o.pictureId === layer.id)] ?? layer.x}%`,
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
    <SeekSegmentView
      v-if="current.segment.type === 'seek' && seekSymbol?.seek && !seekError"
      :symbol="seekSymbol"
      :picture="{
        src: pictureUrl(seekSymbol.seek.pictureKey, 'image'),
        label: pictureLabel(seekSymbol.seek.pictureKey, 'image'),
      }"
      :glow="seekGlow"
      :found="seekFound"
      @tap-wrong="tapSeekWrong"
      @tap-hotspot="tapSeekHotspot"
      @replay-symbol="replaySeekSymbol"
    />
    <SpeechBubble
      v-if="bubbleText"
      class="layered-bubble"
      :class="{
        'layered-bubble--choice':
          current.segment.type === 'choice' || current.segment.type === 'seek',
      }"
      :text="bubbleText"
      :speaker="bubbleSpeaker"
      tail="left"
      :visible="true"
      @replay="replayCurrent"
    />
    <button type="button" class="layered-map capsule" @click="emit('backToMap')">
      回地圖
    </button>
    <ChoiceSegmentView
      v-if="current.segment.type === 'choice'"
      :candidates="candidates"
      :panel-open="parentListOpen"
      :panel-title="parentPanelTitle"
      :can-reshuffle="canReshuffle"
      :reshuffle-disabled="reshuffleSpeaking"
      @reshuffle="reshuffle"
      @open-panel="parentListOpen = true"
      @close-panel="parentListOpen = false"
      @parent-pick="parentPick"
    />
    <div v-if="showContinue" class="layered-end">
      <button
        type="button"
        class="capsule"
        @click="goTo((current.segment as { next: string }).next)"
      >
        繼續
      </button>
    </div>
    <div
      v-if="
        current.segment.type === 'seek' &&
        seekPhase === 'done' &&
        (current.segment as SeekSegment).swapLine
      "
      class="layered-parent-bar"
    >
      <button
        type="button"
        class="capsule"
        :disabled="swapSpeaking"
        @click="swapCard"
      >
        換一張卡
      </button>
    </div>
    <div
      v-if="current.segment.type === 'seek' && seekPhase === 'done'"
      class="layered-end"
    >
      <button
        type="button"
        class="capsule"
        :disabled="swapSpeaking"
        @click="goTo((current.segment as SeekSegment).next as string)"
      >
        繼續
      </button>
    </div>
    <div v-if="current.segment.type === 'ending'" class="layered-end">
      <button type="button" class="capsule" @click="emit('replay')">重播</button>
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

.layered-end {
  position: absolute;
  right: 4%;
  bottom: 5%;
  display: flex;
  gap: 0.6rem;
}

/* Parent control area (US-083): top-right under the map button,
   away from the child's bottom-right end-state buttons. */
.layered-parent-bar {
  position: absolute;
  right: 2%;
  top: 10%;
  display: flex;
  gap: 0.6rem;
}

.layered-error {
  padding: 2rem;
  text-align: center;
}
</style>
