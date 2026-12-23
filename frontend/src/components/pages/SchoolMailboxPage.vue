<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import buztoPointRight from "@/assets/character/buzto/point-right.webp";
import buztoAskFront from "@/assets/character/buzto/ask-front.webp";
import buztoWalkAway from "@/assets/character/buzto/walk-away.webp";
import mailboxBody from "@/assets/school/mailbox-body-open.webp";
import mailboxBodyDoorOpen from "@/assets/school/mailbox-body-door-open.webp";
import mailboxLid from "@/assets/school/mailbox-lid.webp";
import mailboxFlag from "@/assets/school/mailbox-flag.webp";
import InvitationCard from "@/components/molecules/InvitationCard.vue";
import SpeechBubble from "@/components/molecules/controls/SpeechBubble.vue";
import { useSpeech } from "@/composables/useSpeech";
import type { LearningSituationSummary } from "@/interfaces/map";
import { characterKeys, propKeys } from "@/constants/vocabularyKeys";
import { vocabularyIdOf } from "@/state/vocabularyCatalog";
import arrivalAudio from "@/assets/audio/buzto/arrival.mp3";
import boardAudio from "@/assets/audio/buzto/board.mp3";
import cards1Audio from "@/assets/audio/buzto/cards-1.mp3";
import cards2Audio from "@/assets/audio/buzto/cards-2.mp3";
import cards3Audio from "@/assets/audio/buzto/cards-3.mp3";
import departAudio from "@/assets/audio/buzto/depart.mp3";
import emptyAudio from "@/assets/audio/buzto/empty.mp3";
import questionAudio from "@/assets/audio/buzto/question.mp3";
import reshuffleAudio from "@/assets/audio/buzto/reshuffle.mp3";
import returnedAudio from "@/assets/audio/buzto/returned.mp3";
import schoolGateBackground from "@/assets/school/school-gate-background.webp";

// School mailbox page (US-066 T07, step 1): page shell only.
// Elements compose one by one on this canvas — mailbox layer,
// Buzto poses, invitation cards, and lines land in later steps,
// aligned to the anchors in assets/school/anchors.ts.
const router = useRouter();
const route = useRoute();
// S6 (T10, pose stays T06-1): returning from the player reopens
// the mailbox with unchosen cards kept and the played slot
// refilled by the draw session when wired.
const returned = route.query.returned === "1";
const { speak } = useSpeech();

// Open/close toggle: lid flips out, flag lowers, cards spread.
// Size-check step (owner, 2026-12-23): opening shows three copies
// of the same card to judge card size in the scene before the
// draw session supplies real cards (T07 wiring replaces this).
const previewCard: LearningSituationSummary = {
  id: "preview",
  name: "校門聽音找卡",
  learningGoal: "認識注音",
  title: "校門聽音找卡",
  status: "published",
  locationId: "preview",
  revision: 1,
  formatVersion: "1",
  senderId: vocabularyIdOf(characterKeys.cat),
  representativePropId: vocabularyIdOf(propKeys.symbolCardBox),
  invitationText: "卡片被風吹散了，幫我找一找！",
};
const isOpen = ref(returned);

// S1 arrival line (T07-1, pose T06-1): bubble at Buzto's upper
// right; tap replays. Computer TTS for now — pre-generated audio
// in the decided voice recipe replaces it in a later step.
const arrivalLine = "到學校了！看看今天信箱裡有什麼。";
// S2 line (T07-2, pose stays T06-1): cards spread in the top row,
// bubble moves to Buzto's upper left so cards do not cover it.
// Preview count for the fewer-than-three screen check (T07-3);
// the draw session supplies the real count when wired.
const previewCount: number = 3;
const cardsLine =
  previewCount === 0
    ? "今天信箱裡沒有邀請，我們去公告欄看看。"
    : `今天收到${["", "一", "兩", "三"][previewCount]}張邀請，先去找誰呢？`;
// S3 (T08-1, pose T06-2 ask-front): tapping a card enlarges it,
// the sender reads the invitation, Buzto asks the question.
const selected = ref<number | null>(null);
const batch = ref(1);
const questionLine = "要去找他嗎？";
const currentLine = computed(() =>
  departing.value
    ? "走吧，去找他！"
    : selected.value !== null
      ? questionLine
      : isOpen.value
        ? batch.value >= 3
          ? "信箱裡的都看過了，我們去公告欄看看。"
          : batch.value === 2
            ? "信箱裡還有喔，換一批看看。"
            : returned
              ? "回來了！還想找誰呢？"
              : cardsLine
        : arrivalLine,
);
// S4 (T08-2, pose T06-4 walk-away): card flies to the backpack,
// Buzto walks into the gate shrinking, then the player opens.
const departing = ref(false);
const buztoPose = computed(() =>
  departing.value
    ? buztoWalkAway
    : selected.value !== null || batch.value >= 3
      ? buztoAskFront
      : buztoPointRight,
);
function goFindHim() {
  departing.value = true;
  void speak({ kind: "recording", url: departAudio });
  // Preview card has no real situation yet; routing waits for the
  // draw session wiring (T07) so the walk can be judged in-scene.
  if (previewCard.id !== "preview") {
    window.setTimeout(() => {
      void router.push({
        name: "player",
        params: { id: previewCard.id },
      });
    }, 2600);
  }
}
function onCard(n: number) {
  selected.value = n;
  void speak({ kind: "tts", text: previewCard.invitationText });
}
// S5 (T09, pose stays T06-1): reshuffle up to three batches;
// after the third the board is the only way. Board page (US-067)
// not built yet, capsule waits for its route.
const mustUseBoard = computed(() => batch.value >= 3);
function reshuffle() {
  if (mustUseBoard.value) return;
  batch.value += 1;
  selected.value = null;
  void speak({
    kind: "recording",
    url: mustUseBoard.value ? boardAudio : reshuffleAudio,
  });
}
function putBack() {
  selected.value = null;
  speakLine();
}
// Buzto fixed lines are pre-generated recordings (decided voice
// recipe); invitation sentences stay TTS until US-077.
const lineAudio: Record<string, string> = {
  [arrivalLine]: arrivalAudio,
  "今天收到一張邀請，先去找誰呢？": cards1Audio,
  "今天收到兩張邀請，先去找誰呢？": cards2Audio,
  "今天收到三張邀請，先去找誰呢？": cards3Audio,
  "今天信箱裡沒有邀請，我們去公告欄看看。": emptyAudio,
  [questionLine]: questionAudio,
  "走吧，去找他！": departAudio,
  "信箱裡還有喔，換一批看看。": reshuffleAudio,
  "信箱裡的都看過了，我們去公告欄看看。": boardAudio,
  "回來了！還想找誰呢？": returnedAudio,
};
function speakLine() {
  const url = lineAudio[currentLine.value];
  void speak(
    url ? { kind: "recording", url } : { kind: "tts", text: currentLine.value },
  );
}
onMounted(() => {
  speakLine();
  // T13 preload: decode card and pose layers while the child
  // looks at the mailbox, so opening shows no blank flash.
  for (const src of [buztoAskFront, buztoWalkAway]) {
    const img = new Image();
    img.src = src;
    if (typeof img.decode === "function") {
      void img.decode().catch(() => undefined);
    }
  }
});

function onMailbox() {
  isOpen.value = !isOpen.value;
  if (!isOpen.value) selected.value = null;
  speakLine();
}

function backToMap() {
  void router.push({ name: "map" });
}
</script>

<template>
  <main class="school-mailbox">
    <img
      class="background"
      :src="schoolGateBackground"
      alt="學校校門口"
    />
    <img class="buzto" :class="{ departing }" :src="buztoPose" alt="巴茲兔" />
    <SpeechBubble
      class="arrival-bubble"
      :class="{ 'bubble-open': isOpen && batch < 3, 'bubble-center': batch >= 3 }"
      :text="currentLine"
      speaker="巴茲兔"
      tail="left"
      @replay="speakLine"
    />
    <button type="button" class="mailbox" :class="{ open: isOpen && batch < 3 }" aria-label="信箱" :aria-expanded="isOpen" @click="onMailbox">
      <img class="mailbox-flag" :src="mailboxFlag" alt="" />
      <img :src="mailboxBody" alt="" />
      <img class="mailbox-door-open" :src="mailboxBodyDoorOpen" alt="" />
      <img class="mailbox-lid" :src="mailboxLid" alt="" />
      <span class="place-label">信箱</span>
    </button>
    <template v-if="isOpen && !departing && batch < 3">
      <InvitationCard
        v-for="n in previewCount"
        :key="n"
        class="scene-card"
        :class="[
          `scene-card-${previewCount}-${n}`,
          { 'card-selected': selected === n, 'card-dimmed': selected !== null && selected !== n },
        ]"
        :situation="previewCard"
        @select="onCard(n)"
      />
      <div v-if="selected === null" class="batch-controls">
        <button
          v-if="!mustUseBoard"
          type="button"
          class="choice-button"
          @click="reshuffle"
        >
          換一批
        </button>
      </div>
      <div v-if="selected !== null" class="choice-buttons">
        <button type="button" class="choice-button" @click="putBack">
          放回去
        </button>
        <button type="button" class="choice-button choice-go" @click="goFindHim">
          去找他
        </button>
      </div>
    </template>
    <button type="button" class="board-capsule" :class="{ highlighted: mustUseBoard && isOpen }">
      公告欄
    </button>
    <button type="button" class="back-to-map" @click="backToMap">
      回地圖
    </button>
  </main>
</template>

<style scoped>
.school-mailbox {
  /* Fixed 16:9 stage, centered: on squarer screens (tablets) the
     leftover space splits evenly above and below instead of all
     collecting at the bottom. */
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(100%, calc(100dvh * 16 / 9));
  aspect-ratio: 16 / 9;
  max-height: 100dvh;
  overflow: hidden;
}

.background {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.buzto {
  transition: left 2.4s ease-in, bottom 2.4s ease-in, height 2.4s ease-in;
  position: absolute;
  /* Anchor: bottom-center at 18% / 96% of the canvas (anchors.ts). */
  left: 18%;
  bottom: 4%;
  height: 55%;
  transform: translateX(-50%);
  pointer-events: none;
  filter: drop-shadow(0 6px 6px rgba(91, 58, 34, 0.25));
}

.buzto.departing {
  left: 50%;
  bottom: 34%;
  height: 26%;
  z-index: 5;
}

.school-mailbox .arrival-bubble {
  position: absolute;
  left: 24%;
  top: 22%;
  max-width: 24%;
  transform: scale(0.8);
  transform-origin: bottom left;
  color: #5b3a22;
  transition: left 0.4s ease, top 0.4s ease;
}

.school-mailbox .arrival-bubble.bubble-open {
  left: 2%;
  top: 6%;
}

/* End of browsing (S5): cards leave, mailbox closes, Buzto faces
   the child, bubble centers to point at the board. */
.school-mailbox .arrival-bubble.bubble-center {
  left: 38%;
  top: 18%;
}

.mailbox {
  position: absolute;
  /* Anchor: bottom-center at 82% / 87.5% of the canvas (anchors.ts). */
  left: 82%;
  bottom: 12.5%;
  width: 15%;
  transform: translateX(-50%);
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  font: inherit;
}

.mailbox .mailbox-flag {
  position: absolute;
  left: -22%;
  top: -34%;
  height: 62%;
  width: auto;
  pointer-events: none;
  transform-origin: 88% 96%;
  transition: transform 0.6s ease;
}

.mailbox.open .mailbox-flag {
  transform: rotate(-78deg);
}

.mailbox .mailbox-door-open {
  position: absolute;
  left: 0;
  top: 0;
  opacity: 0;
  transition: opacity 0.35s ease;
  pointer-events: none;
}

.mailbox.open .mailbox-door-open {
  opacity: 1;
}

.mailbox .mailbox-lid {
  position: absolute;
  left: 9%;
  top: 31.5%;
  width: 52%;
  height: 31%;
  pointer-events: none;
  transition: opacity 0.35s ease;
}

.mailbox.open .mailbox-lid {
  opacity: 0;
}

.mailbox img {
  width: 100%;
  display: block;
  filter: drop-shadow(0 8px 8px rgba(91, 58, 34, 0.4));
}

/* Same text capsule as town map places. */
.place-label {
  position: absolute;
  left: 50%;
  top: 80%;
  transform: translateX(-50%);
  white-space: nowrap;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  font-family: var(--font-body);
  font-weight: 700;
  border-radius: 999px;
  padding: 0.45rem 1.2rem;
  box-shadow: 0 2px 8px rgba(91, 58, 34, 0.25);
}

.mailbox:hover .place-label,
.mailbox:focus-visible .place-label {
  background: #c65d3a;
  color: #fff;
}

.mailbox:focus-visible {
  outline: none;
}

.back-to-map {
  position: absolute;
  top: 1rem;
  right: 1rem;
  padding: 0.45rem 1.2rem;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  font-family: var(--font-body);
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(91, 58, 34, 0.25);
  cursor: pointer;
}

.back-to-map:hover,
.back-to-map:focus-visible {
  background: #c65d3a;
  color: #fff;
}

.back-to-map:focus-visible {
  outline: none;
}
.scene-card {
  position: absolute;
  /* Top row (owner size check 2026-12-23): card slightly larger, text halved. */
  top: 7%;
  height: 42%;
  transform: translateX(-50%);
  filter: drop-shadow(0 6px 6px rgba(91, 58, 34, 0.25));
}

/* Card row centers as a group when fewer than three (T07-3). */
.scene-card-3-1 { left: 32%; }
.scene-card-3-2 { left: 50%; }
.scene-card-3-3 { left: 68%; }
.scene-card-2-1 { left: 41%; }
.scene-card-2-2 { left: 59%; }
.scene-card-1-1 { left: 50%; }

.scene-card {
  transition: left 0.4s ease, height 0.4s ease, opacity 0.4s ease;
  cursor: pointer;
  animation: card-fly-in 0.55s ease-out both;
}

.scene-card-3-2, .scene-card-2-2 { animation-delay: 0.12s; }
.scene-card-3-3 { animation-delay: 0.24s; }

/* T13 fly-in: cards rise from the mailbox side, transform and
   opacity only so layout never reflows mid-animation. */
@keyframes card-fly-in {
  from {
    opacity: 0;
    transform: translate(18vw, 32vh) scale(0.4);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) scale(1);
  }
}

.scene-card.card-selected {
  left: 50%;
  height: 58%;
  z-index: 3;
}

.scene-card.card-dimmed {
  opacity: 0.45;
  height: 32%;
}

.batch-controls {
  position: absolute;
  left: 50%;
  bottom: 6%;
  transform: translateX(-50%);
  z-index: 4;
}

.board-capsule {
  position: absolute;
  top: 1rem;
  left: 1rem;
  padding: 0.45rem 1.2rem;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  font-family: var(--font-body);
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(91, 58, 34, 0.25);
  cursor: pointer;
  z-index: 4;
}

.board-capsule:hover,
.board-capsule:focus-visible,
.board-capsule.highlighted {
  background: #c65d3a;
  color: #fff;
}

.choice-buttons {
  position: absolute;
  left: 50%;
  bottom: 6%;
  transform: translateX(-50%);
  display: flex;
  gap: 1.2rem;
  z-index: 4;
}

.choice-button {
  padding: 0.7rem 2rem;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 248, 236, 0.96);
  color: #5b3a22;
  font-family: var(--font-display);
  font-size: clamp(1rem, 2.4vw, 1.4rem);
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 4px 10px rgba(91, 58, 34, 0.25);
}

.choice-button:hover,
.choice-button:focus-visible {
  background: #c65d3a;
  color: #fff;
}
</style>
