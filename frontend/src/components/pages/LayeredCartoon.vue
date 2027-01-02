<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, toRaw, watch } from "vue";

import CapsuleButton from "@/components/molecules/controls/CapsuleButton.vue";
import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import { useSpeech } from "@/composables/useSpeech";
import {
  CHOICE_CONSTANTS,
  choiceLoadError,
  useChoiceSegment,
} from "@/composables/cartoon/useChoiceSegment";
import ChoiceSegmentView from "@/components/organisms/cartoon/ChoiceSegmentView.vue";
import { useReactionSegment } from "@/composables/cartoon/useReactionSegment";
import { useSeekSegment } from "@/composables/cartoon/useSeekSegment";
import type {
  LocatedSegment,
  PlaybackLine,
} from "@/interfaces/playback";
import SeekSegmentView from "@/components/organisms/cartoon/SeekSegmentView.vue";
import ZhuyinSeekReferenceCard from "@/components/organisms/cartoon/ZhuyinSeekReferenceCard.vue";
import ZhuyinSeekReveal from "@/components/organisms/cartoon/ZhuyinSeekReveal.vue";
import { catalogHasMedia, catalogKeyOrSelf } from "@/state/catalog";
import { zhuyinSymbolForCardKey } from "@/services/zhuyinData";
import {
  carriedPictureUrl,
  imageRef,
  imageRefById,
  layerPictureRef,
  layerPictureUrl,
  recordingUrl,
  singlePicture,
  singlePictureCarried,
  singlePictureById,
} from "@/services/catalogMedia";
import { preloadImageUrls } from "@/services/imagePreload";
import { layerHeight } from "@/services/layerHeight";
import {
  choiceOptionPictureId,
  type ChoiceSegment,
  type ScriptData,
  type SceneLayer,
  type ScriptScene,
  type ScriptSegment,
  type SeekSegment,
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

const located = computed<Map<string, LocatedSegment>>(() => {
  const map = new Map<string, LocatedSegment>();
  for (const scene of props.script.scenes) {
    for (const segment of scene.segments) {
      map.set(segment.id, { scene, segment });
    }
  }
  return map;
});

const layerError = computed<string | null>(() => {
  const carried = (ref: { key: string; name: string }) =>
    catalogHasMedia(ref.key, ref.name);
  for (const scene of props.script.scenes) {
    if (!carried(imageRefById(scene.backgroundId))) {
      return `未登記的圖層背景：${scene.backgroundId}`;
    }
    for (const layer of scene.layers ?? []) {
      if (!carried(layerPictureRef(layer))) {
        return layer.kind === "character"
          ? `未登記的角色姿勢：${layer.id}／${layer.pose ?? ""}`
          : `未登記的圖層圖片：${layer.id}`;
      }
    }
    for (const segment of scene.segments) {
      if (segment.type === "choice") {
        for (const option of segment.options) {
          // US-105: the kind shape is data, checked on the raw
          // document — an option that mixes the two kinds'
          // fields up, or drops its display text, is a script
          // error and fails the load loudly. The checks read
          // the option as raw fields: the static types claim
          // the shape already holds, the load has to verify it.
          const raw = option as {
            kind?: string;
            text?: unknown;
            itemId?: string;
            pictureId?: string;
          };
          const optionLabel = `選項 ${segment.id}／${option.id}`;
          if (raw.kind !== "item" && raw.kind !== "text") {
            return `${optionLabel} 未宣告 kind（item／text）`;
          }
          if (typeof raw.text !== "string" || !raw.text) {
            return `${optionLabel} 缺顯示文字（text）`;
          }
          if (raw.kind === "item") {
            if (!raw.itemId) {
              return `${optionLabel} 是 item 選項但缺 itemId`;
            }
            if (raw.pictureId !== undefined) {
              return `${optionLabel} 是 item 選項但帶了 pictureId`;
            }
          } else if (raw.itemId !== undefined) {
            return `${optionLabel} 是 text 選項但帶了 itemId`;
          }
          const pictureId = choiceOptionPictureId(option);
          if (pictureId) {
            if (!carried(imageRefById(pictureId))) {
              return `未登記的選項圖片：${pictureId}`;
            }
            if (
              !(scene.layers ?? []).some(
                (layer) => layer.id === pictureId,
              )
            ) {
              return `選項圖片不在場景圖層中：${pictureId}`;
            }
          }
        }
        const loadError = choiceLoadError(segment);
        if (loadError) return loadError;
      }
    }
    // A seek segment resolves its target from a record; the
    // choice that wrote the record must be all-item, because
    // backtracking collects its options' items as the seek's
    // possible set (US-105, the frontend half of the backend
    // write-path rule).
    for (const segment of scene.segments) {
      if (segment.type !== "seek" || !segment.fromRecord) continue;
      for (const otherScene of props.script.scenes) {
        for (const candidate of otherScene.segments) {
          if (
            candidate.type === "choice" &&
            candidate.recordAs === segment.fromRecord &&
            candidate.options.some((o) => o.kind !== "item")
          ) {
            return `seek 段落 ${segment.id} 的來源選項須全為 item：${candidate.id}`;
          }
        }
      }
    }
  }
  return null;
});

const speech = useSpeech();
const currentId = ref(props.script.start);
const current = computed<LocatedSegment | null>(
  () => located.value.get(currentId.value) ?? null,
);
/** The current scene's layers with presented heights resolved
 *  (US-109 T03): a layer that omits its height derives it from
 *  its item's baseHeight and the scene's framingScale through
 *  services/layerHeight; a layer that writes its height keeps
 *  it. The templates below render only these. */
const resolvedLayers = computed(() => {
  const scene = current.value?.scene;
  if (!scene) return [];
  return (scene.layers ?? []).map((layer) => ({
    ...layer,
    height: layerHeight(scene, layer),
  }));
});
const lineDone = ref(false);
const records = ref<Record<string, string>>({});
/** The label each record fills `{key}` placeholders with —
 *  the chosen option's name, written alongside the record
 *  itself (US-090; the component player tracks the same
 *  pair). */
const recordLabels = ref<Record<string, string>>({});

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

/** The module line currently on the bubble, whichever
 *  segment module put it there (US-080 T07d: the core holds
 *  module lines for every module — a choice side line, a seek
 *  sequence line). The modules own their lines' sequencing;
 *  the bubble and playback stay here with the core. A choice
 *  side line clears itself when it ends; a seek line stays
 *  until the module replaces it or the segment changes. */
const moduleLine = ref<PlaybackLine | null>(null);

const bubbleText = computed(() => {
  if (moduleLine.value) return moduleLine.value.text;
  return segmentText.value;
});
const bubbleSpeaker = computed(() => {
  const segment = current.value?.segment;
  if (moduleLine.value) {
    return (
      speakerNames[catalogKeyOrSelf(moduleLine.value.speakerId)] ?? ""
    );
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
  inSegmentAnswered,
  lastWrongOptionId,
  lastWrongPickSeq,
  roundTargetOptionId,
  dealForCurrent,
  enter: enterChoice,
  leave: leaveChoice,
  pick,
  reshuffle,
  parentPick,
  replayRoundPrompt,
  nextRound,
  finishRound,
} = useChoiceSegment({
  current: () => current.value,
  playSideLine: (line, after) => playModuleLine(line, after, false),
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
    if (option) {
      recordLabels.value = {
        ...recordLabels.value,
        [recordAs]: option.name,
      };
    }
    if (option && typeof option.next === "string") goTo(option.next);
  },
  sideLineActive: () => moduleLine.value !== null,
  playRecording: (audioKey) => {
    // Same wiring as the seek host's (US-069 S4 T08): a bare
    // recording belongs to the current choice segment's
    // speaker, and the catalog lookup throws naming the item
    // and key when the data is missing.
    const segment = current.value?.segment;
    if (!segment || segment.type !== "choice") {
      throw new Error("playRecording called outside a choice segment");
    }
    const url = recordingUrl(segment.speaker, audioKey);
    void speech.speak({ kind: "recording", url }).catch(() => {});
  },
});

// A script that starts on the choice segment deals during
// setup, so the first render already shows the batch; later
// entries deal through the module's enter().
dealForCurrent();

/** Round presentation (US-069 S4 T08): booleans the choice
 *  view's round controls key on, derived from the module's
 *  round state — the view itself knows nothing about rounds. */
const roundInProgress = computed(
  () => roundTargetOptionId.value !== null,
);
const showRoundReplay = computed(
  () => roundInProgress.value && !inSegmentAnswered.value,
);
const showRoundChoices = computed(
  () => roundInProgress.value && inSegmentAnswered.value,
);

/** The card-box layer of the current scene, when the scene
 *  carries one (by its catalog key): the answered round's
 *  card flies to the box's layer position. A scene without
 *  a box collects the card in place — the box is a
 *  presentation element, not script data the load requires. */
const cardBoxLayer = computed(
  () =>
    (current.value?.scene.layers ?? []).find(
      (layer) =>
        layer.kind === "picture" &&
        catalogKeyOrSelf(layer.id) === "prop-symbol-card-box",
    ) ?? null,
);

/** The option a picture layer shows, for the card
 *  presentation classes below. */
function layerOptionId(layerId: string): string | null {
  const segment = current.value?.segment;
  if (!segment || segment.type !== "choice") return null;
  return (
    segment.options.find((o) => choiceOptionPictureId(o) === layerId)
      ?.id ?? null
  );
}

/** The wrong-picked card shakes: the module's wrong-pick
 *  sequence drives this (the same card picked wrong twice
 *  shakes twice), the timer clears the class so the next
 *  wrong pick can hang it again. */
const shakenOptionId = ref<string | null>(null);
let shakeTimer: ReturnType<typeof setTimeout> | undefined;
watch(lastWrongPickSeq, () => {
  shakenOptionId.value = lastWrongOptionId.value;
  clearTimeout(shakeTimer);
  shakeTimer = setTimeout(() => {
    shakenOptionId.value = null;
  }, 600);
});

const {
  phase: seekPhase,
  swapSpeaking,
  symbol: seekSymbol,
  presentation: seekPresentation,
  canSwap: seekCanSwap,
  error: seekError,
  enter: enterSeek,
  leave: leaveSeek,
  tapWrong: tapSeekWrong,
  tapHotspot: tapSeekHotspot,
  replaySymbol: replaySeekSymbol,
  swapCard,
} = useSeekSegment({
  current: () => current.value,
  playLine: (line, after) => playModuleLine(line, after, true),
  showLine: (line) => {
    moduleLine.value = line;
  },
  playRecording: (audioKey) => {
    // Recordings hang on the speaker's catalog item under the
    // line key (US-098): a bare recording belongs to the current
    // seek segment's speaker, and the catalog lookup throws
    // naming the item and key when the data is missing.
    const segment = current.value?.segment;
    if (!segment || segment.type !== "seek") {
      throw new Error("playRecording called outside a seek segment");
    }
    const url = recordingUrl(segment.speaker, audioKey);
    void speech.speak({ kind: "recording", url }).catch(() => {});
  },
  records: () => records.value,
  symbolForOption: (optionId) => {
    for (const { segment: candidate } of located.value.values()) {
      if (candidate.type !== "choice") continue;
      const option = candidate.options.find((o) => o.id === optionId);
      if (option) {
        // US-105: the seek resolves through the option's item
        // directly — no more picture -> card key reverse lookup.
        // US-087: the symbol is derived from the item's catalog
        // data; an item that carries no zhuyin teaching data is
        // not a zhuyin card and resolves to null, as before.
        if (option.kind !== "item") return null;
        return zhuyinSymbolForCardKey(catalogKeyOrSelf(option.itemId));
      }
    }
    return null;
  },
  pictureRegistered: (key) => singlePictureCarried(key),
  pictureFor: (key) => singlePicture(key),
  // The seek module's end notice (US-080 T07a): it carries
  // facts only — the core clears the named record and returns
  // the flow to the choice segment that recorded it, resolved
  // from the segment data by the core. No choice segment
  // recording under that key is a data error, reported loudly.
  endSegment: ({ clearRecordKey }) => {
    const rest = { ...records.value };
    delete rest[clearRecordKey];
    records.value = rest;
    const restLabels = { ...recordLabels.value };
    delete restLabels[clearRecordKey];
    recordLabels.value = restLabels;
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

/** The reaction module (US-090): at enter it resolves its
 *  segment's text against the records and hands the core
 *  the finished line; the playback head speaks it with the
 *  ordinary line machinery in speakSegment. */
const { enter: enterReaction, leave: leaveReaction } =
  useReactionSegment({
    current: () => current.value,
    records: () => records.value,
    recordLabels: () => recordLabels.value,
    setLine: (line) => {
      moduleLine.value = line;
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
    if (option) pictureId = choiceOptionPictureId(option) ?? null;
  }
  return pictureId;
});

/** Every option picture id in the script's choice segments, so
 *  the picked ending can hide the unpicked cards. */
const allOptionPictureIds = computed(() => {
  const ids = new Set<string>();
  for (const { segment } of located.value.values()) {
    if (segment.type === "choice") {
      for (const option of segment.options) {
        const pictureId = choiceOptionPictureId(option);
        if (pictureId) ids.add(pictureId);
      }
    }
  }
  return ids;
});

const isPickedEnding = computed(
  () => current.value?.segment.type === "ending" && pickedPictureId.value,
);

const showContinue = computed(() => {
  const item = current.value;
  if (
    !item ||
    (item.segment.type !== "line" && item.segment.type !== "reaction") ||
    !lineDone.value
  )
    return false;
  const next =
    typeof item.segment.next === "string"
      ? located.value.get(item.segment.next)
      : undefined;
  return !!next && next.scene.id !== item.scene.id;
});

function layerSrc(layer: SceneLayer): string {
  return layerPictureUrl(layer);
}

/** Core constants (US-080 T07d): the player core's own
 *  timing values live in one table, like the segment
 *  modules' constants. */
const PLAYER_CONSTANTS = {
  /** Beat between a finished line and the next segment's
   *  line inside one scene, ms. */
  lineChainBeatMs: 450,
} as const;

/** Every line start bumps this, and so does every segment
 *  change. A line that ends as failed because a NEWER line
 *  superseded it (useSpeech cancels the old recording when a
 *  new one starts) must not act on its ending — neither arm
 *  the tap-to-replay recovery nor advance a line chain: the
 *  newer line owns the flow. Only a line that failed while
 *  still current (autoplay refused it) arms the recovery,
 *  and only a line that was not superseded advances its
 *  chain. The rule covers every playback path through the
 *  playback head (US-080 T07d): segment lines, module lines,
 *  and the bubble-tap replay. */
let lineGeneration = 0;

/** Play a segment module's line on the bubble (US-080 T07d:
 *  one path for every module). The core holds the line in
 *  moduleLine; `sticky` is the module's nature — a seek line
 *  stays on the bubble until the module replaces it, a
 *  choice side line clears itself when it ends. A superseded
 *  line does not run its follow-up; a line that fails while
 *  still current still advances, for the same reason as
 *  speakText. */
function playModuleLine(
  line: PlaybackLine,
  after: (() => void) | undefined,
  sticky: boolean,
) {
  const generation = ++lineGeneration;
  moduleLine.value = line;
  lineDone.value = false;
  const url =
    line.audioUrl ??
    (line.audioKey
      ? recordingUrl(line.speakerId, line.audioKey)
      : undefined);
  const settle = (advance: boolean) => {
    lineDone.value = true;
    // toRaw: the ref hands back a reactive proxy of the
    // line, which is never === the object the module passed.
    if (!sticky && toRaw(moduleLine.value) === line) {
      moduleLine.value = null;
    }
    if (advance) after?.();
  };
  void speech
    .speak(url ? { kind: "recording", url } : { kind: "tts", text: line.text })
    .then((finished) => {
      if (!finished && generation !== lineGeneration) {
        // Superseded by a newer line: leave the newer line's
        // bubble alone and do not run this line's follow-up.
        settle(false);
        return;
      }
      settle(true);
    })
    .catch(() => {
      settle(generation === lineGeneration);
    });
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
  if (segment.type === "reaction") {
    // The reaction module resolved its line at enter and
    // handed it over (moduleLine); it plays through the same
    // segment-line path as a line segment's own line, so a
    // reaction advances and waits at scene borders exactly
    // like a line (US-090).
    if (!moduleLine.value) {
      lineDone.value = true;
      return;
    }
    playSegmentLine(moduleLine.value, segment);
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
  playSegmentLine(
    {
      speakerId: segment.speaker,
      text,
      audioKey:
        segment.type === "line" || segment.type === "choice"
          ? segment.audio
          : undefined,
    },
    segment,
  );
}

/** Play one segment line (US-093): the minimal shape — a
 *  speaker and a text — is the baseline, and the recording
 *  capability attaches only when the data carries an audio
 *  key. That lookup is the only place a segment line
 *  consults the catalog (US-098: recordings hang on the
 *  speaker's catalog item under the line key, and a key the
 *  catalog does not carry throws naming both); a line
 *  without a key goes straight to computer voice and never
 *  pays for the recording pipeline. */
function playSegmentLine(line: PlaybackLine, segment: ScriptSegment) {
  const url =
    line.audioUrl ??
    (line.audioKey
      ? recordingUrl(line.speakerId, line.audioKey)
      : undefined);
  speakText(line.text, url, segment);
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
    // scenes and choices wait for the child's tap. A reaction's
    // line follows the same rule (US-090).
    if (segment.type === "line" || segment.type === "reaction") {
      const next =
        typeof segment.next === "string"
          ? located.value.get(segment.next)
          : undefined;
      if (next && next.scene.id === current.value?.scene.id) {
        const from = currentId.value;
        setTimeout(() => {
          if (currentId.value === from) goTo(segment.next as string);
        }, PLAYER_CONSTANTS.lineChainBeatMs);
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
  // A segment change supersedes every line still in flight:
  // bumping the generation makes their endings inert before
  // the voice even stops (US-080 T07d, the whole-chain rule).
  ++lineGeneration;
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
  if (outgoing?.type === "reaction") leaveReaction();
  currentId.value = id;
  moduleLine.value = null;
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
  else if (segment?.type === "reaction") enterReaction();
}

/** Bubble tap replay: replay only the line currently on the
 *  bubble, never restart a segment's sequence. The replay
 *  joins the generation rule (US-080 T07d): it supersedes
 *  the line in flight, whose ending must not advance a chain
 *  or arm the tap recovery against the replay. */
function replayCurrent() {
  if (moduleLine.value) {
    const line = moduleLine.value;
    ++lineGeneration;
    const url = line.audioKey
      ? recordingUrl(line.speakerId, line.audioKey)
      : undefined;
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
  const addRef = (ref: { key: string; name: string }) => {
    const url = carriedPictureUrl(ref);
    if (url) urls.add(url);
  };
  for (const scene of props.script.scenes) {
    addRef(imageRefById(scene.backgroundId));
    for (const layer of scene.layers ?? []) {
      addRef(layerPictureRef(layer));
    }
  }
  for (const { segment } of located.value.values()) {
    if (segment.type !== "choice") continue;
    for (const option of segment.options) {
      const pictureId = choiceOptionPictureId(option);
      if (pictureId) addRef(imageRefById(pictureId));
      if (option.kind === "item") {
        const symbol = zhuyinSymbolForCardKey(
          catalogKeyOrSelf(option.itemId),
        );
        if (symbol?.seek) addRef(imageRef(symbol.cardKey));
      }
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
      :src="singlePictureById(current.scene.backgroundId).src"
      :alt="singlePictureById(current.scene.backgroundId).label"
    />
    <template v-if="isPickedEnding">
      <img
        v-for="(layer, i) in resolvedLayers.filter(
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
        :src="singlePictureById(pickedPictureId!).src"
        :alt="singlePictureById(pickedPictureId!).label"
        :style="{ left: '50%', top: '44%', height: '58%' }"
      />
    </template>
    <template v-else>
      <template
        v-for="(layer, i) in resolvedLayers"
        :key="i"
      >
        <button
          v-if="
            current.segment.type === 'choice' &&
            optionLayers.some((o) => o.id === layer.id) &&
            visibleOptions.some((o) => choiceOptionPictureId(o) === layer.id)
          "
          type="button"
          class="layered-layer layered-card"
          :class="{
            'layered-card-shake': layerOptionId(layer.id) === shakenOptionId,
            'layered-card-collected':
              inSegmentAnswered &&
              layerOptionId(layer.id) === roundTargetOptionId &&
              !!cardBoxLayer,
            'layered-card-collected-inplace':
              inSegmentAnswered &&
              layerOptionId(layer.id) === roundTargetOptionId &&
              !cardBoxLayer,
          }"
          :disabled="!cardsSettled || !!moduleLine"
          :style="{
            left: `${CHOICE_CONSTANTS.cardSlotX[visibleOptions.findIndex((o) => choiceOptionPictureId(o) === layer.id)] ?? layer.x}%`,
            top: `${layer.y}%`,
            height: `${layer.height}%`,
            transform: `translate(-50%, -50%) rotate(${layer.rotation ?? 0}deg)`,
            ...(inSegmentAnswered &&
            layerOptionId(layer.id) === roundTargetOptionId &&
            cardBoxLayer
              ? {
                  '--fly-left': `${cardBoxLayer.x}%`,
                  '--fly-top': `${cardBoxLayer.y}%`,
                }
              : {}),
          }"
          @click="
            pick(
              (current.segment as ChoiceSegment).options.find(
                (o) => choiceOptionPictureId(o) === layer.id,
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
      v-if="current.segment.type === 'seek' && seekPresentation && !seekError"
      :presentation="seekPresentation"
      :done="seekPhase === 'done'"
      :can-swap="seekCanSwap"
      :controls-disabled="swapSpeaking"
      @tap-wrong="tapSeekWrong"
      @tap-hotspot="tapSeekHotspot"
      @swap="swapCard"
      @advance="goTo((current.segment as SeekSegment).next as string)"
    >
      <template #reference>
        <ZhuyinSeekReferenceCard
          v-if="seekSymbol"
          :glyph="seekSymbol.glyph"
        />
      </template>
      <template #reveal>
        <ZhuyinSeekReveal
          v-if="seekSymbol?.seek && seekPresentation"
          :glyph="seekSymbol.glyph"
          :scale-x="seekPresentation.reveal.scaleX"
          :scale-y="seekPresentation.reveal.scaleY"
          @replay="replaySeekSymbol"
        />
      </template>
    </SeekSegmentView>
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
    <CapsuleButton class="layered-map" @click="emit('backToMap')">
      回地圖
    </CapsuleButton>
    <ChoiceSegmentView
      v-if="current.segment.type === 'choice'"
      :candidates="candidates"
      :panel-open="parentListOpen"
      :panel-title="parentPanelTitle"
      :can-reshuffle="canReshuffle"
      :reshuffle-disabled="reshuffleSpeaking"
      :show-replay="showRoundReplay"
      :show-round-choices="showRoundChoices"
      :controls-disabled="!!moduleLine"
      @reshuffle="reshuffle"
      @open-panel="parentListOpen = true"
      @close-panel="parentListOpen = false"
      @parent-pick="parentPick"
      @replay-round="replayRoundPrompt"
      @next-round="nextRound"
      @finish-round="finishRound"
    />
    <div v-if="showContinue" class="layered-end">
      <CapsuleButton @click="goTo((current.segment as { next: string }).next)">
        繼續
      </CapsuleButton>
    </div>
    <div v-if="current.segment.type === 'ending'" class="layered-end">
      <CapsuleButton @click="emit('replay')">重播</CapsuleButton>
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

/* A wrong pick shakes its card (US-069 S4 T08): the class is
   hung by the assembly for the animation's duration, keyed
   on the module's wrong-pick sequence so a repeat wrong pick
   on the same card shakes again. */
.layered-card-shake {
  animation: layered-card-shake 0.5s ease-in-out;
}

@keyframes layered-card-shake {
  0%,
  100% {
    margin-left: 0;
  }
  20% {
    margin-left: -1.2%;
  }
  40% {
    margin-left: 1.2%;
  }
  60% {
    margin-left: -0.9%;
  }
  80% {
    margin-left: 0.9%;
  }
}

/* The answered round's card flies into the card box: the
   assembly sets --fly-left/--fly-top from the box layer's
   position, and the box-less variant collects the card in
   place (shrinks and fades where it is). */
.layered-card-collected {
  animation: layered-card-collected 0.7s ease-in forwards;
}

@keyframes layered-card-collected {
  to {
    left: var(--fly-left);
    top: var(--fly-top);
    scale: 0.25;
    opacity: 0.35;
  }
}

.layered-card-collected-inplace {
  animation: layered-card-collected-inplace 0.7s ease-in forwards;
}

@keyframes layered-card-collected-inplace {
  to {
    scale: 0.25;
    opacity: 0.35;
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

.layered-error {
  padding: 2rem;
  text-align: center;
}
</style>
