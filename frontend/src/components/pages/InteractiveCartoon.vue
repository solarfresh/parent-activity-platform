<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";

import ChoiceGroup from "@/components/organisms/controls/ChoiceGroup.vue";
import PictureButton from "@/components/molecules/controls/PictureButton.vue";
import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import MotherCharacter from "@/components/organisms/character/MotherCharacter.vue";
import RabbitCharacter from "@/components/organisms/character/RabbitCharacter.vue";
import BearCharacter from "@/components/organisms/character/BearCharacter.vue";
import CatCharacter from "@/components/organisms/character/CatCharacter.vue";
import PropPicture from "@/components/molecules/props/PropPicture.vue";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import BowlContents from "@/components/organisms/props/BowlContents.vue";
import MaterialTray from "@/components/organisms/props/MaterialTray.vue";
import SnackPlate from "@/components/organisms/props/SnackPlate.vue";
import CartoonStage from "@/components/organisms/scene/CartoonStage.vue";
import EffectLayer from "@/components/organisms/scene/EffectLayer.vue";
import ParentBar from "@/components/organisms/controls/ParentBar.vue";
import {
  getSceneBackground,
  sceneBackgroundIds,
} from "@/components/organisms/scene/sceneBackgrounds";
import SlideTrack from "@/components/organisms/track/SlideTrack.vue";
import AnchorBox from "@/components/molecules/scene/AnchorBox.vue";
import { useScriptFlow } from "@/composables/useScriptFlow";
import { effectKeys as effectVocabularyIds, propKeys as propIds } from "@/constants/vocabularyKeys";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";
import { useFullscreen } from "@/composables/useFullscreen";
import { useSegmentSpeech } from "@/composables/useSegmentSpeech";
import { useSpeech } from "@/composables/useSpeech";
import type { ChoiceRecord, ScriptData } from "@/interfaces/flow";
import type { FlightRequest } from "@/interfaces/scene";
import {
  bearAction,
  bearVisible,
  bowlContents,
  bubbleSpeaker,
  bubbleText,
  bubbleZhuyin,
  catAction,
  catVisible,
  choiceStates,
  decorationColor,
  fillRecord,
  materialStates,
  motherAction,
  motherVisible,
  plateVisible,
  rabbitAction,
  rabbitAppearance,
  rabbitVisible,
  sceneBackgroundKey,
  sceneStageMode,
  stageFocus,
  stepLabel,
  trackMode,
} from "@/state/interactiveCartoonState";

/**
 * InteractiveCartoon assembly page (T25): the six domains composed
 * into one playable situation. The page stores no story state — that
 * lives in useScriptFlow. It only maps segment state onto component
 * props (state/interactiveCartoonState.ts, one place) and feeds component
 * events back into the flow. Layout positions all live here as CSS
 * proportions; anchors register actual elements for flights.
 *
 * Decisions: page lives in pages/ and eats script data; since F3
 * App.vue loads the situation the child picked on the Strawberry
 * Town map and hands it here, and the ending panel reports
 * back-to-map / replay to App (D10).
 * Visual problems are listed after the user's local run and fixed
 * per domain, not patched over here.
 *
 * R5 (2026-12-16): segment effects render through the central
 * EffectLayer (D09), the centre prop pops in on change (dome
 * shakes, reveal spins and glows with the slogan), and the
 * ParentBar carries progress, step label, sound toggle, and
 * restart; practice confirmation is the prototype's two parent
 * buttons (done / practise again via the replay callback).
 *
 * R2b (2026-12-16): script interpretation is resolved centrally
 * in the flow; this page wires the resolved scene (registered
 * background by backgroundId, stage palette, characters present,
 * step label), centre prop, effect state, appearance record, and
 * record-mapped practice word onto components, and passes the
 * propPictures and sceneBackgrounds registry ids so load
 * validation can reject unknown picture and background ids.
 */
const props = defineProps<{ script: ScriptData }>();
const emit = defineEmits<{
  finished: [records: ChoiceRecord];
  /** Ending panel (F3, D10): parent returns to the town map. */
  backToMap: [];
  /** Ending panel (F3, D10 option A): App reloads the script and
   *  remounts the player instead of resetting flow state here. */
  replay: [];
}>();

const speech = useSpeech();
/** F5: fullscreen applies to the player container only (brief
 *  option B), toggled from the parent bar. */
const playerRoot = ref<HTMLElement | null>(null);
const fullscreen = useFullscreen(() => playerRoot.value);
const started = ref(false);
const ended = ref(false);
const seenReaction = ref(false);
const flight = ref<FlightRequest | null>(null);
const segmentSpeech = useSegmentSpeech(speech);
const { speechFailed, trackTarget } = segmentSpeech;

const flow = useScriptFlow({
  script: props.script,
  knownPictureIds: propPictureIds,
  knownBackgroundIds: sceneBackgroundIds,
  onSegment: (segment) => {
    if (segment.type === "reaction") seenReaction.value = true;
    segmentSpeech.resetForSegment();
    void segmentSpeech.speakSegment(segment, speechContext());
  },
  onReplay: (segment) => {
    void segmentSpeech.speakSegment(segment, speechContext(true));
  },
  onEnd: (records) => {
    ended.value = true;
    emit("finished", records);
  },
});

const segment = flow.current;
const records = flow.records;

/** Flow context handed to the voice orchestration per call; the
 *  flow callbacks above are what trigger speaking, so the context
 *  is assembled here instead of captured at creation. */
function speechContext(isReplay = false) {
  return {
    fillText: (text: string) =>
      fillRecord(text, records.value, flow.recordLabels.value),
    practiceWord: flow.practiceWord.value,
    practicePhase: flow.practicePhase.value,
    isReplay,
    onSpeechDone: () => flow.speechDone(),
  };
}

function start() {
  started.value = true;
  ended.value = false;
  seenReaction.value = false;
  flow.start();
}

function restart() {
  segmentSpeech.cancelPending();
  flight.value = null;
  seenReaction.value = false;
  ended.value = false;
  flow.reset();
  flow.start();
}

function onChoiceSelect(id: string) {
  segmentSpeech.cancelPending();
  flow.select(id);
}

function onMaterialSelect(id: string) {
  const seg = segment.value;
  if (seg?.type !== "material") return;
  const item = seg.items.find((entry) => entry.id === id);
  if (!item) return;
  segmentSpeech.cancelPending();
  flight.value = { id, picture: item.picture, from: "tray", to: "bowl" };
  flow.select(id);
}

function onFlightDone() {
  flight.value = null;
  flow.flightDone();
}

function onParentConfirm() {
  flow.press();
  void segmentSpeech.speakPraise(() => flow.speechDone());
}

function onContinue() {
  speechFailed.value = false;
  flow.speechDone();
}

const focus = computed(() => stageFocus(segment.value));
const bubble = computed(() =>
  bubbleText(segment.value, records.value, flow.recordLabels.value),
);
const zhuyin = computed(() =>
  bubbleZhuyin(segment.value, flow.practiceWord.value),
);
const stageMode = computed(() => sceneStageMode(flow.scene.value));
/** Registered background for the scene's backgroundId (issue #56).
 *  Load validation already rejected unknown ids; if one still
 *  reaches here it is a programming error, so fail loudly naming
 *  the id instead of silently showing the kitchen. */
const backgroundComponent = computed(() => {
  const backgroundId = sceneBackgroundKey(flow.scene.value);
  const entry = getSceneBackground(backgroundId);
  if (!entry) {
    throw new Error(`Unknown scene background id "${backgroundId}"`);
  }
  return entry.component;
});
const speaker = computed(() => bubbleSpeaker(segment.value));
const currentStepLabel = computed(() => stepLabel(flow.scene.value));
const appearance = computed(() => rabbitAppearance(records.value));
const centreProp = flow.centreProp;
const effectIds = computed(() =>
  flow.effects.value.map((effect) => effect.id).join(" "),
);
const sceneIndex = computed(() =>
  Math.max(
    0,
    props.script.scenes.findIndex((scene) => scene.id === flow.scene.value?.id),
  ),
);
const centrePropKey = computed(() =>
  centreProp.value
    ? `${centreProp.value.id}:${JSON.stringify(centreProp.value.params)}`
    : "",
);
const centrePropClass = computed(() => ({
  "is-dome":
    centreProp.value !== null &&
    vocabularyKeyOrSelf(centreProp.value.id) === propIds.dome,
  "is-ball":
    centreProp.value !== null &&
    vocabularyKeyOrSelf(centreProp.value.id) === propIds.ball,
  "is-reveal": flow.effects.value.some(
    (effect) => vocabularyKeyOrSelf(effect.id) === effectVocabularyIds.slogan,
  ),
}));
const rabbit = computed(() =>
  rabbitAction(segment.value, speech.speaking.value),
);
const mother = computed(() =>
  motherAction(segment.value, speech.speaking.value),
);
const bear = computed(() => bearAction(segment.value, speech.speaking.value));
const cat = computed(() => catAction(segment.value, speech.speaking.value));
const showBear = computed(() => bearVisible(flow.scene.value));
const showCat = computed(() => catVisible(flow.scene.value));
const showRabbit = computed(() => rabbitVisible(flow.scene.value));
const showMother = computed(() =>
  motherVisible(segment.value, flow.scene.value),
);
const showTrack = computed(() => segment.value?.type === "practice");
const trackStops = computed(() =>
  segment.value?.type === "practice"
    ? (flow.practiceWord.value?.symbols ?? [])
    : [],
);
const mode = computed(() => trackMode(segment.value, flow.practicePhase.value));
const showChoices = computed(() => segment.value?.type === "choice");
const showTray = computed(() => segment.value?.type === "material");
const trayItems = computed(() =>
  segment.value?.type === "material" ? segment.value.items : [],
);
const trayStates = computed(() =>
  materialStates(segment.value, flow.materials.value, flight.value !== null),
);
const bowl = computed(() => bowlContents(props.script, flow.materials.value));
const showBowl = computed(
  () => showTray.value || bowl.value.length > 0,
);
const showPlate = computed(
  () =>
    // The centre prop carries the finished snack since R4b; the
    // old plate only shows for scripts without a centre prop, so
    // the two never overlap (tracker item 6).
    !centreProp.value &&
    plateVisible(segment.value, seenReaction.value),
);
const practicePictureId = computed(() =>
  segment.value?.type === "practice"
    ? flow.practiceWord.value?.pictureId
    : undefined,
);
const practiceParentWord = computed(() =>
  segment.value?.type === "practice"
    ? flow.practiceWord.value?.word
    : undefined,
);
const plateContents = computed(() => bowl.value);
const plateColor = computed(() => decorationColor(records.value));
const showConfirm = computed(
  () =>
    segment.value?.type === "practice" &&
    flow.practicePhase.value === "practise",
);
const showContinue = computed(
  () => speechFailed.value && flow.waitingFor.value === "speech",
);
const optionsLocked = computed(() => flight.value !== null);
const optionStates = computed(() =>
  choiceStates(segment.value, optionsLocked.value),
);

onBeforeUnmount(() => {
  segmentSpeech.cancelPending();
});
</script>

<template>
  <div ref="playerRoot" class="interactive-cartoon" :data-effects="effectIds">
    <CartoonStage
      :focus="focus"
      :scene-key="flow.scene.value?.id ?? 'kitchen'"
      :flight="flight"
      @flight-done="onFlightDone"
    >
      <template #background>
        <component :is="backgroundComponent" :mode="stageMode" />
      </template>

      <AnchorBox v-if="showRabbit" anchor-id="character" class="pos-rabbit">
        <RabbitCharacter
          :action="rabbit"
          :appearance="appearance"
          facing="right"
          @action-done="flow.actionDone()"
          @tap="flow.replay()"
        />
      </AnchorBox>

      <div v-if="showBear" class="pos-bear">
        <BearCharacter :action="bear" facing="left" @action-done="flow.actionDone()" @tap="flow.replay()" />
      </div>
      <div v-if="showCat" class="pos-cat">
        <CatCharacter :action="cat" facing="left" @action-done="flow.actionDone()" @tap="flow.replay()" />
      </div>
      <div v-if="showMother" class="pos-mother" :class="{ 'pos-mother--park': showBear }">
        <MotherCharacter
          :action="mother"
          facing="left"
          @action-done="flow.actionDone()"
          @tap="flow.replay()"
        />
      </div>

      <AnchorBox v-if="showTray" anchor-id="tray" class="pos-tray">
        <MaterialTray
          :items="trayItems"
          :states="trayStates"
          @select="onMaterialSelect"
        />
      </AnchorBox>

      <AnchorBox v-if="showBowl" anchor-id="bowl" class="pos-bowl">
        <BowlContents :contents="bowl" />
      </AnchorBox>

      <!-- Centre prop resolved by the flow (R2b): omitted in a
           segment keeps the previous prop, null clears it. The
           drawing is the registered picture for the prop id, with
           resolved parameters forwarded (R4b: snack kind/sauce). -->
      <div
        v-if="centreProp"
        :key="centrePropKey"
        class="pos-prop"
        :class="centrePropClass"
      >
        <PropPicture
          :picture-id="centreProp.id"
          :params="centreProp.params"
        />
      </div>

      <AnchorBox v-if="showPlate" anchor-id="plate" class="pos-plate">
        <SnackPlate
          :contents="plateContents"
          :decoration-color="plateColor"
          :finished="ended"
        />
      </AnchorBox>

      <template #overlay>
        <!-- Practice track lives in the overlay, above the dim
             layer: background and characters dim for focus, but
             the zhuyin symbols stay full-bright (tracker item 1). -->
        <div v-if="showTrack" class="pos-track">
          <!-- Practice picture (R4b): the word's registered picture
               above the track, as in the prototype overlay. -->
          <div v-if="practicePictureId" class="pos-track__picture">
            <PropPicture :picture-id="practicePictureId" />
          </div>
          <SlideTrack
            :key="`${segment?.id}-${trackStops.join('')}`"
            :stops="trackStops"
            :mode="mode"
            :target-index="trackTarget"
            @complete="flow.actionDone()"
          />
          <p v-if="practiceParentWord" class="pos-track__parent">
            家長看：{{ practiceParentWord }}
          </p>
        </div>

        <EffectLayer
          v-if="started"
          :effects="flow.effects.value"
          :segment-key="segment?.id"
        />

        <ParentBar
          v-if="started"
          :step-label="ended ? undefined : currentStepLabel"
          :scene-index="sceneIndex"
          :scene-count="script.scenes.length"
          :sound-on="!speech.muted.value"
          :fullscreen="fullscreen.isFullscreen.value"
          :fullscreen-supported="fullscreen.supported.value"
          @toggle-sound="speech.toggleMuted()"
          @restart="restart"
          @toggle-fullscreen="fullscreen.toggle()"
        />

        <div v-if="started && !ended && bubble" class="pos-bubble">
          <SpeechBubble
            :text="bubble"
            :zhuyin="zhuyin"
            :speaker="speaker"
            :tail="speaker === '兔媽媽' ? 'right' : 'left'"
            @replay="flow.replay()"
          />
        </div>

        <div v-if="showChoices" class="pos-choices">
          <ChoiceGroup
            :options="flow.visibleOptions.value"
            :states="optionStates"
            @select="onChoiceSelect"
          />
        </div>

        <div v-if="showConfirm" class="pos-parent pos-parent--practice">
          <button type="button" class="practice-button" @click="flow.replay()">
            🔁 再練一次
          </button>
          <button
            type="button"
            class="practice-button practice-button--done"
            @click="onParentConfirm"
          >
            👍 他滑好了
          </button>
        </div>

        <div v-else-if="showContinue" class="pos-parent">
          <PictureButton
            picture="▶️"
            name="繼續"
            audience="parent"
            @press="onContinue"
          />
        </div>

        <div v-if="!started" class="pos-panel">
          <p class="panel-title">{{ script.title }}</p>
          <PictureButton picture="▶️" name="開始" audience="parent" @press="start" />
        </div>

        <div v-else-if="ended" class="pos-panel">
          <p class="panel-title">🎉 播完了</p>
          <div class="panel-actions">
            <PictureButton
              picture="🗺️"
              name="回地圖"
              audience="parent"
              @press="emit('backToMap')"
            />
            <PictureButton
              picture="🔁"
              name="再播一次"
              audience="parent"
              @press="emit('replay')"
            />
          </div>
        </div>
      </template>
    </CartoonStage>
  </div>
</template>

<style scoped>
.interactive-cartoon {
  width: 100%;
  height: 100dvh;
}
.interactive-cartoon:fullscreen {
  height: 100%;
  background: #fff8ec;
}
.pos-rabbit {
  left: 4%;
  bottom: 8%;
  width: min(30%, 300px);
}
.pos-bear { position:absolute; right:18%; bottom:8%; width:min(24%,240px); }
.pos-cat { position:absolute; right:38%; bottom:8%; width:min(22%,220px); }
.pos-mother--park { right:1%; width:min(17%,170px); opacity:.96; }
.pos-mother {
  position: absolute;
  right: 4%;
  bottom: 8%;
  width: min(30%, 300px);
}
.pos-track {
  position: absolute;
  /* Centre-top, below the bubble; the sides belong to the two
     characters (US-021: the old 14%-86% span put the zhuyin ends
     on both characters). */
  /* Narrower and lower than the first layout (Q04): the backing
     stays clear of the rabbit's ear on the left and the parent
     button on the right, and below the speech bubble. */
  left: 27%;
  right: 27%;
  top: 21%;
  /* Dark practice backing, as in the prototype overlay: white
     zhuyin symbol cards on dark translucent fill (US-022: plain
     black text over the kitchen background was unreadable). The
     backing lives in the assembly layout with the track position;
     SlideTrack itself stays presentation of stops and guide only. */
  padding: 12px 16px;
  backdrop-filter: blur(2px);
  border-radius: var(--slide-track-card-radius);
  background: var(--slide-track-card-bg);
  box-shadow: var(--slide-track-card-shadow);
}
.pos-track__picture {
  width: min(34%, 150px);
  aspect-ratio: 5 / 4;
  margin: 0 auto;
  filter: drop-shadow(0 10px 16px rgba(0, 0, 0, 0.4));
}
.pos-track__parent {
  margin: 2px 0 0;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.75);
}
.pos-prop {
  position: absolute;
  left: 50%;
  bottom: 14%;
  width: min(26%, 260px);
  aspect-ratio: 5 / 4;
  transform: translateX(-50%);
  /* Pop in whenever the centre prop changes (keyed above). */
  animation: prop-pop 520ms cubic-bezier(0.2, 1.6, 0.4, 1);
}
.pos-prop.is-ball { width:min(13%,130px); bottom:30%; animation: ball-toss 1.8s ease-in-out infinite; }
@keyframes ball-toss { 0%,100%{transform:translateX(-140%) translateY(0)} 50%{transform:translateX(40%) translateY(-90px)} }
.pos-prop.is-dome {
  /* The covered dome wiggles while the child guesses. */
  animation:
    prop-pop 520ms cubic-bezier(0.2, 1.6, 0.4, 1),
    dome-shake 1.6s ease-in-out 560ms infinite;
}
.pos-prop.is-reveal {
  /* Reveal: the finished snack spins in with a glow under the
     slogan (R5). */
  animation: prop-reveal 1100ms cubic-bezier(0.2, 1.4, 0.4, 1);
  filter: drop-shadow(0 0 26px rgba(255, 217, 59, 0.9));
}
@keyframes prop-pop {
  0% {
    transform: translateX(-50%) scale(0.3);
    opacity: 0;
  }
  70% {
    transform: translateX(-50%) scale(1.12);
    opacity: 1;
  }
  100% {
    transform: translateX(-50%) scale(1);
    opacity: 1;
  }
}
@keyframes dome-shake {
  0%,
  100% {
    transform: translateX(-50%) rotate(0deg);
  }
  25% {
    transform: translateX(-52%) rotate(-2.4deg);
  }
  75% {
    transform: translateX(-48%) rotate(2.4deg);
  }
}
@keyframes prop-reveal {
  0% {
    transform: translateX(-50%) scale(0.2) rotate(-180deg);
    opacity: 0;
  }
  70% {
    transform: translateX(-50%) scale(1.18) rotate(14deg);
    opacity: 1;
  }
  100% {
    transform: translateX(-50%) scale(1) rotate(0deg);
    opacity: 1;
  }
}
.pos-tray {
  left: 24%;
  bottom: 4%;
  width: min(52%, 560px);
}
.pos-bowl {
  left: 44%;
  bottom: 16%;
  width: min(18%, 180px);
}
.pos-plate {
  left: 58%;
  bottom: 10%;
  width: min(24%, 240px);
}
.pos-bubble {
  position: absolute;
  left: 26%;
  top: 9%;
  width: min(58%, 560px);
}
.pos-choices {
  position: absolute;
  left: 50%;
  bottom: 5%;
  transform: translateX(-50%);
}
.pos-parent {
  position: absolute;
  right: 3%;
  bottom: 4%;
}
.pos-parent--practice {
  display: flex;
  gap: 10px;
}
.practice-button {
  padding: 12px 18px;
  border: 3px solid #3d2c29;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.95);
  box-shadow: 0 4px 0 #3d2c29;
  font-size: clamp(16px, 2.6vw, 20px);
  font-weight: 900;
  color: #3d2c29;
  cursor: pointer;
}
.practice-button:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #3d2c29;
}
.practice-button--done {
  background: #ffd93b;
}
.pos-panel {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 24px 32px;
  border-radius: 20px;
  background: rgba(255, 253, 247, 0.92);
  box-shadow: 0 8px 32px rgba(60, 48, 24, 0.25);
}
.panel-actions {
  display: flex;
  gap: 12px;
}
.panel-title {
  margin: 0;
  font-size: clamp(24px, 5vw, 40px);
  font-weight: 700;
}
</style>
