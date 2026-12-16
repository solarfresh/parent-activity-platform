<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";

import ChoiceGroup from "@/components/organisms/controls/ChoiceGroup.vue";
import PictureButton from "@/components/molecules/controls/PictureButton.vue";
import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import MotherCharacter from "@/components/organisms/character/MotherCharacter.vue";
import RabbitCharacter from "@/components/organisms/character/RabbitCharacter.vue";
import PropPicture from "@/components/molecules/props/PropPicture.vue";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import BowlContents from "@/components/organisms/props/BowlContents.vue";
import MaterialTray from "@/components/organisms/props/MaterialTray.vue";
import SnackPlate from "@/components/organisms/props/SnackPlate.vue";
import CartoonStage from "@/components/organisms/scene/CartoonStage.vue";
import KitchenScene from "@/components/organisms/scene/KitchenScene.vue";
import SlideTrack from "@/components/organisms/track/SlideTrack.vue";
import AnchorBox from "@/components/molecules/scene/AnchorBox.vue";
import { useScriptFlow } from "@/composables/useScriptFlow";
import { useSegmentSpeech } from "@/composables/useSegmentSpeech";
import { useSpeech } from "@/composables/useSpeech";
import type { ChoiceRecord, ScriptData } from "@/interfaces/flow";
import type { FlightRequest } from "@/interfaces/scene";
import {
  bowlContents,
  bubbleSpeaker,
  bubbleText,
  bubbleZhuyin,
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
  sceneStageMode,
  stageFocus,
  stepLabel,
  trackMode,
} from "@/state/interactiveCartoonState";

/**
 * InteractiveCartoon assembly page (T25): the six domains composed
 * into one playable episode. The page stores no story state — that
 * lives in useScriptFlow. It only maps segment state onto component
 * props (state/interactiveCartoonState.ts, one place) and feeds component
 * events back into the flow. Layout positions all live here as CSS
 * proportions; anchors register actual elements for flights.
 *
 * Decisions (2026-12-15): page lives in pages/, eats script data,
 * App.vue plays the egg-tart episode directly for visual/voice
 * verification until the amusement-park entry (T15) replaces it.
 * Visual problems are listed after the user's local run and fixed
 * per domain, not patched over here.
 *
 * R2b (2026-12-16): script interpretation is resolved centrally
 * in the flow; this page wires the resolved scene (background
 * lighting, characters present, step label), centre prop, effect
 * state, appearance record, and record-mapped practice word onto
 * components, and passes the propPictures registry ids so load
 * validation can reject unknown picture ids.
 */
const props = defineProps<{ script: ScriptData }>();
const emit = defineEmits<{ finished: [records: ChoiceRecord] }>();

const speech = useSpeech();
const started = ref(false);
const ended = ref(false);
const seenReaction = ref(false);
const flight = ref<FlightRequest | null>(null);
const segmentSpeech = useSegmentSpeech(speech);
const { speechFailed, trackTarget } = segmentSpeech;

const flow = useScriptFlow({
  script: props.script,
  knownPictureIds: propPictureIds,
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
const speaker = computed(() => bubbleSpeaker(segment.value));
const currentStepLabel = computed(() => stepLabel(flow.scene.value));
const appearance = computed(() => rabbitAppearance(records.value));
const centreProp = flow.centreProp;
const effectIds = computed(() =>
  flow.effects.value.map((effect) => effect.id).join(" "),
);
const rabbit = computed(() =>
  rabbitAction(segment.value, speech.speaking.value),
);
const mother = computed(() =>
  motherAction(segment.value, speech.speaking.value),
);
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
  <div class="interactive-cartoon" :data-effects="effectIds">
    <CartoonStage
      :focus="focus"
      :scene-key="flow.scene.value?.id ?? 'kitchen'"
      :flight="flight"
      @flight-done="onFlightDone"
    >
      <template #background>
        <KitchenScene :mode="stageMode" />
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

      <div v-if="showMother" class="pos-mother">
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
      <div v-if="centreProp" class="pos-prop">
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

        <div v-if="started && !ended && currentStepLabel" class="pos-step">
          {{ currentStepLabel }}
        </div>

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

        <div v-if="showConfirm" class="pos-parent">
          <PictureButton
            picture="👍"
            name="家長確認"
            audience="parent"
            @press="onParentConfirm"
          />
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
          <PictureButton
            picture="🔁"
            name="再播一次"
            audience="parent"
            @press="restart"
          />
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
.pos-rabbit {
  left: 4%;
  bottom: 8%;
  width: min(30%, 300px);
}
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
}
.pos-step {
  position: absolute;
  left: 3%;
  top: 3%;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.85);
  font-size: 15px;
  font-weight: 700;
  color: #5b4a3a;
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
  top: 4%;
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
.panel-title {
  margin: 0;
  font-size: clamp(24px, 5vw, 40px);
  font-weight: 700;
}
</style>
