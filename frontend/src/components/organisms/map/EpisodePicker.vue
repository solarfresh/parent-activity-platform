<script setup lang="ts">
import { ref } from "vue";

import {
  describeEpisode,
  episodePictureFor,
} from "@/components/organisms/map/episodePictures";
import { useSpeech } from "@/composables/useSpeech";
import type {
  EpisodePickerEmits,
  EpisodePickerProps,
  EpisodeSummary,
} from "@/interfaces/map";

/**
 * Episode picking inside a place (F2, D09): after tapping a place
 * on the town map, the child chooses an episode picture here before
 * anything plays. Hovering or focusing a picture speaks the episode
 * title (D06); touch has no hover, so the first touch previews the
 * title and tapping the already-previewed picture selects it, the
 * same behaviour as the map. Selecting emits select-episode for F3
 * playback wiring; this component never plays an episode itself.
 * Pictures come from the episode-UUID registry (option A).
 *
 * The episodes come from the place's picker slot (T02b): while a
 * reload is in flight the previous list keeps showing with a
 * loading indicator, and a reload error keeps the list with a
 * retry banner instead of replacing it with an error screen.
 */
const props = defineProps<EpisodePickerProps>();
const emit = defineEmits<EpisodePickerEmits>();

const { speak } = useSpeech();
const previewedId = ref<string | null>(null);

function describe(episode: EpisodeSummary) {
  previewedId.value = episode.id;
  void speak({ kind: "tts", text: describeEpisode(episode) });
}

function onPointerEnter(event: PointerEvent, episode: EpisodeSummary) {
  if (event.pointerType === "touch") return;
  describe(episode);
}

function onClick(event: MouseEvent, episode: EpisodeSummary) {
  const isTouch = (event as PointerEvent).pointerType === "touch";
  if (isTouch && previewedId.value !== episode.id) {
    describe(episode);
    return;
  }
  emit("select-episode", episode);
}
</script>

<template>
  <section class="episode-picker" :aria-label="`${props.location.name}選集`">
    <header class="picker-header">
      <button type="button" class="back-button" @click="emit('back-to-map')">
        ← 回地圖
      </button>
      <h1 class="picker-title">{{ props.location.name }}</h1>
      <span v-if="props.location.learning_goal" class="picker-goal">
        {{ props.location.learning_goal }}
      </span>
    </header>

    <p v-if="props.loading" class="picker-loading" aria-live="polite">
      載入中…
    </p>

    <div v-if="props.error" class="picker-error" role="alert">
      <p>選集載入失敗：{{ props.error }}</p>
      <button type="button" class="back-button" @click="emit('retry')">
        再試一次
      </button>
    </div>

    <p
      v-if="props.episodes !== null && props.episodes.length === 0 && !props.loading"
      class="picker-empty"
    >
      這裡還沒有可以看的卡通，先回地圖看看別的地方吧。
    </p>

    <div v-else-if="props.episodes" class="episode-list">
      <button
        v-for="episode in props.episodes"
        :key="episode.id"
        type="button"
        class="episode"
        :class="{ previewed: previewedId === episode.id }"
        :aria-label="describeEpisode(episode)"
        @pointerenter="onPointerEnter($event, episode)"
        @focus="describe(episode)"
        @click="onClick($event, episode)"
      >
        <svg class="episode-picture" viewBox="0 0 200 160" aria-hidden="true">
          <g stroke="#3d2c29" stroke-width="5" stroke-linejoin="round">
            <template v-if="episodePictureFor(episode) === 'snack'">
              <!-- Egg tart with a heart: making a snack for mother. -->
              <path
                d="M100 34 C88 18 66 24 66 42 C66 56 84 66 100 78 C116 66 134 56 134 42 C134 24 112 18 100 34Z"
                fill="#ef6f9c"
              />
              <path
                d="M28 92 L40 138 Q100 154 160 138 L172 92 Q158 78 144 90 Q130 76 116 88 Q100 74 84 88 Q70 76 56 90 Q42 78 28 92Z"
                fill="#d98a2b"
              />
              <ellipse cx="100" cy="90" rx="62" ry="19" fill="#f7b733" />
              <ellipse cx="100" cy="88" rx="44" ry="12" fill="#fcd34d" />
            </template>
            <template v-else-if="episodePictureFor(episode) === 'park'">
              <!-- Ball between trees: joining play at the park. -->
              <rect x="22" y="82" width="13" height="52" rx="6" fill="#8a5a36" />
              <circle cx="28" cy="58" r="34" fill="#4da65a" />
              <rect x="165" y="82" width="13" height="52" rx="6" fill="#8a5a36" />
              <circle cx="172" cy="58" r="34" fill="#5cb86a" />
              <circle cx="100" cy="84" r="46" fill="#ef5d6a" />
              <path
                d="M62 58 Q100 84 138 58 M62 112 Q100 84 138 112"
                fill="none"
                stroke="#fffdf6"
                stroke-width="11"
              />
              <path d="M100 38 V130" fill="none" stroke="#f2b705" stroke-width="11" />
            </template>
            <template v-else>
              <!-- Generic episode: a play star until artwork is registered. -->
              <path
                d="M100 18 l17 36 39 5 -28 27 7 39 -35 -19 -35 19 7 -39 -28 -27 39 -5Z"
                fill="#ffd93b"
              />
              <path d="M88 62 L122 82 L88 102Z" fill="#e4572e" />
            </template>
          </g>
        </svg>
        <span class="episode-title">{{ episode.title }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.episode-picker {
  min-height: 100dvh;
  padding: 24px;
  background: linear-gradient(#aee7ff, #fff3d6);
  box-sizing: border-box;
}
.picker-header {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.back-button {
  padding: 10px 20px;
  border: 3px solid #3d2c29;
  border-radius: 999px;
  background: #fffdf7;
  color: #3d2c29;
  font: inherit;
  font-size: 20px;
  font-weight: 800;
  cursor: pointer;
}
.picker-title {
  margin: 0;
  font-size: clamp(30px, 5vw, 44px);
  font-weight: 900;
  color: #3d2c29;
}
.picker-goal {
  font-size: 15px;
  font-weight: 700;
  color: #6b4a3a;
  background: rgb(255 253 247 / 0.85);
  border-radius: 999px;
  padding: 3px 12px;
}
.picker-loading {
  margin-top: 24px;
  text-align: center;
  font-size: 20px;
  font-weight: 800;
  color: #6b4a3a;
}
.picker-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
  margin-top: 24px;
  font-size: 20px;
  font-weight: 800;
  color: #3d2c29;
}
.picker-empty {
  margin-top: 64px;
  text-align: center;
  font-size: 24px;
  font-weight: 800;
  color: #3d2c29;
}
.episode-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 28px;
  margin-top: 48px;
}
.episode {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 22px 26px;
  border: 4px solid transparent;
  border-radius: 32px;
  background: transparent;
  cursor: pointer;
  font: inherit;
}
.episode.previewed,
.episode:focus-visible {
  border-color: #3d2c29;
  background: rgb(255 253 247 / 0.85);
  outline: none;
}
.episode-picture {
  width: clamp(160px, 34vw, 260px);
  height: auto;
  display: block;
  filter: drop-shadow(0 4px 0 rgb(61 44 41 / 0.25));
}
.episode-title {
  font-size: clamp(22px, 4vw, 32px);
  font-weight: 900;
  color: #3d2c29;
  text-shadow: 0 2px 0 #fffdf7;
}
</style>
