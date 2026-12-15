<script setup lang="ts">
import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  ref,
  type PropType,
} from "vue";

import ChoiceGroup from "@/components/organisms/controls/ChoiceGroup.vue";
import PictureButton from "@/components/molecules/controls/PictureButton.vue";
import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import MotherCharacter from "@/components/organisms/character/MotherCharacter.vue";
import RabbitCharacter from "@/components/organisms/character/RabbitCharacter.vue";
import BowlContents from "@/components/organisms/props/BowlContents.vue";
import MaterialTray from "@/components/organisms/props/MaterialTray.vue";
import SnackPlate from "@/components/organisms/props/SnackPlate.vue";
import CartoonStage from "@/components/organisms/scene/CartoonStage.vue";
import KitchenScene from "@/components/organisms/scene/KitchenScene.vue";
import SlideTrack from "@/components/organisms/track/SlideTrack.vue";
import { useScriptFlow } from "@/composables/useScriptFlow";
import { useSpeech } from "@/composables/useSpeech";
import type { ChoiceRecord, ScriptData, ScriptSegment } from "@/interfaces/flow";
import {
  stageAnchorKey,
  type FlightRequest,
} from "@/interfaces/scene";
import {
  bowlContents,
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
  stageFocus,
  trackMode,
} from "./interactiveCartoonState";

/**
 * InteractiveCartoon assembly page (T25): the six domains composed
 * into one playable episode. The page stores no story state — that
 * lives in useScriptFlow. It only maps segment state onto component
 * props (interactiveCartoonState.ts, one place) and feeds component
 * events back into the flow. Layout positions all live here as CSS
 * proportions; anchors register actual elements for flights.
 *
 * Decisions (2026-12-15): page lives in pages/, eats script data,
 * App.vue plays the egg-tart episode directly for visual/voice
 * verification until the amusement-park entry (T15) replaces it.
 * Visual problems are listed after the user's local run and fixed
 * per domain, not patched over here.
 */
const props = defineProps<{ script: ScriptData }>();
const emit = defineEmits<{ finished: [records: ChoiceRecord] }>();

/** Anchor wrapper: registers its element centre with the stage
 *  registry under the given id (tray/bowl/plate/character). Lives
 *  inside the stage so it can inject the registry. */
const AnchorBox = defineComponent({
  props: { anchorId: { type: String, required: true } },
  setup(anchorProps, { slots }) {
    const registry = inject(stageAnchorKey, null);
    const el = ref<HTMLElement | null>(null);
    const getPosition = (stageRect: DOMRect) => {
      if (!el.value) return null;
      const rect = el.value.getBoundingClientRect();
      return {
        x: (rect.left + rect.width / 2 - stageRect.left) / stageRect.width,
        y: (rect.top + rect.height / 2 - stageRect.top) / stageRect.height,
      };
    };
    // Register lazily on first measure: the element exists by then,
    // and unmount cleanup is handled by re-registration per mount.
    const register = () => registry?.register(anchorProps.anchorId, getPosition);
    register();
    onBeforeUnmount(() => registry?.unregister(anchorProps.anchorId));
    return () =>
      h(
        "div",
        {
          ref: el,
          class: "anchor-box",
          onVnodeMounted: register,
        },
        slots.default?.(),
      );
  },
});

const speech = useSpeech();
const started = ref(false);
const ended = ref(false);
const seenReaction = ref(false);
const flight = ref<FlightRequest | null>(null);
const trackTarget = ref(0);
const speechFailed = ref(false);
let speechSeq = 0;

const flow = useScriptFlow({
  script: props.script,
  onSegment: (segment) => {
    if (segment.type === "reaction") seenReaction.value = true;
    trackTarget.value = 0;
    speechFailed.value = false;
    void speakSegment(segment);
  },
  onReplay: (segment) => {
    void speakSegment(segment, true);
  },
  onEnd: (records) => {
    ended.value = true;
    emit("finished", records);
  },
});

const segment = flow.current;
const records = flow.records;

/** Voice orchestration per segment type. Advance happens only via
 *  flow.speechDone() after the voice actually finishes; a cancelled
 *  or failed line never advances (a parent continue button appears
 *  instead, so playback cannot stall on a silent device). */
async function speakSegment(seg: ScriptSegment, isReplay = false) {
  const seq = ++speechSeq;
  const current = () => seq === speechSeq;
  switch (seg.type) {
    case "line":
    case "reaction":
    case "ending": {
      const ok = await speech.speak({
        kind: "tts",
        text: fillRecord(seg.text, records.value),
        zhuyin: seg.type === "line" ? seg.zhuyin : undefined,
      });
      if (!current()) return;
      if (ok) flow.speechDone();
      else speechFailed.value = true;
      break;
    }
    case "choice":
    case "material":
      await speech.speak({ kind: "tts", text: seg.prompt });
      break;
    case "practice": {
      if (seg.mode === "challenge" && !isReplay) {
        await speech.speak({ kind: "tts", text: seg.prompt });
        break;
      }
      await speech.speak({ kind: "tts", text: seg.prompt });
      if (!current()) return;
      // Slide with the lengthened zhuyin demonstration. Replay
      // steps back first, matching the hand-slide motion.
      trackTarget.value = 0;
      await new Promise((resolve) => setTimeout(resolve, 350));
      if (!current()) return;
      trackTarget.value = seg.content.symbols.length - 1;
      const ok = await speech.speakZhuyin(
        seg.content.symbols,
        seg.content.word,
      );
      if (!current()) return;
      if (ok && flow.practicePhase.value === "demo") flow.speechDone();
      else if (!ok && flow.practicePhase.value === "demo") {
        speechFailed.value = true;
      }
      break;
    }
  }
}

function start() {
  started.value = true;
  ended.value = false;
  seenReaction.value = false;
  flow.start();
}

function restart() {
  speechSeq += 1;
  speech.cancel();
  flight.value = null;
  seenReaction.value = false;
  ended.value = false;
  flow.reset();
  flow.start();
}

function onChoiceSelect(id: string) {
  speechSeq += 1;
  speech.cancel();
  flow.select(id);
}

function onMaterialSelect(id: string) {
  const seg = segment.value;
  if (seg?.type !== "material") return;
  const item = seg.items.find((entry) => entry.id === id);
  if (!item) return;
  speechSeq += 1;
  speech.cancel();
  flight.value = { id, picture: item.picture, from: "tray", to: "bowl" };
  flow.select(id);
}

function onFlightDone() {
  flight.value = null;
  flow.flightDone();
}

async function onParentConfirm() {
  flow.press();
  const seq = ++speechSeq;
  const ok = await speech.speak({ kind: "tts", text: "好棒，滑得很好！" });
  if (seq !== speechSeq) return;
  if (ok) flow.speechDone();
  else speechFailed.value = true;
}

function onContinue() {
  speechFailed.value = false;
  flow.speechDone();
}

const focus = computed(() => stageFocus(segment.value));
const bubble = computed(() => bubbleText(segment.value, records.value));
const zhuyin = computed(() => bubbleZhuyin(segment.value));
const rabbit = computed(() =>
  rabbitAction(segment.value, speech.speaking.value),
);
const mother = computed(() =>
  motherAction(segment.value, speech.speaking.value),
);
const showMother = computed(() => motherVisible(segment.value));
const showTrack = computed(() => segment.value?.type === "practice");
const trackStops = computed(() =>
  segment.value?.type === "practice" ? segment.value.content.symbols : [],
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
const showPlate = computed(() =>
  plateVisible(segment.value, seenReaction.value),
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
  speechSeq += 1;
  speech.cancel();
});
</script>

<template>
  <div class="interactive-cartoon">
    <CartoonStage
      :focus="focus"
      scene-key="kitchen"
      :flight="flight"
      @flight-done="onFlightDone"
    >
      <template #background>
        <KitchenScene lighting="day" />
      </template>

      <AnchorBox anchor-id="character" class="pos-rabbit">
        <RabbitCharacter
          :action="rabbit"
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

      <div v-if="showTrack" class="pos-track">
        <SlideTrack
          :key="`${segment?.id}-${trackStops.join('')}`"
          :stops="trackStops"
          :mode="mode"
          :target-index="trackTarget"
          @complete="flow.actionDone()"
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

      <AnchorBox v-if="showPlate" anchor-id="plate" class="pos-plate">
        <SnackPlate
          :contents="plateContents"
          :decoration-color="plateColor"
          :finished="ended"
        />
      </AnchorBox>

      <template #overlay>
        <div v-if="started && !ended && bubble" class="pos-bubble">
          <SpeechBubble
            :text="bubble"
            :zhuyin="zhuyin"
            tail="left"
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
.anchor-box {
  position: absolute;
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
  left: 14%;
  right: 14%;
  top: 30%;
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
