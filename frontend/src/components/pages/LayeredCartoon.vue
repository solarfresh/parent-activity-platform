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
import { preloadImageUrls } from "@/services/imagePreload";
import { dealZhuyinBatches } from "@/services/zhuyinBatches";
import type {
  ChoiceSegment,
  ScriptData,
  ScriptScene,
  ScriptSegment,
  SeekSegment,
} from "@/interfaces/flow";
import { characterKeys as characterIds } from "@/constants/vocabularyKeys";

import buztoLetsPickUp from "@/assets/audio/buzto/courtyard-lets-pick-up.mp3";
import buztoSwapCard from "@/assets/audio/buzto/courtyard-swap-card.mp3";
import buztoThreeCardsHere from "@/assets/audio/buzto/courtyard-three-cards-here.mp3";
import buztoSeekCupReplay from "@/assets/audio/buzto/courtyard-seek-cup-tap-replay.mp3";
import buztoSeekDoorReplay from "@/assets/audio/buzto/courtyard-seek-door-tap-replay.mp3";
import buztoSeekSproutReplay from "@/assets/audio/buzto/courtyard-seek-sprout-tap-replay.mp3";
import buztoSeekGrandmaReplay from "@/assets/audio/buzto/courtyard-seek-grandma-tap-replay.mp3";
import buztoSeekSpilledCupReplay from "@/assets/audio/buzto/courtyard-seek-spilled-cup-tap-replay.mp3";
import buztoSeekKnifeReplay from "@/assets/audio/buzto/courtyard-seek-knife-tap-replay.mp3";
import buztoSeekSoccerReplay from "@/assets/audio/buzto/courtyard-seek-soccer-tap-replay.mp3";
import buztoSeekBirdReplay from "@/assets/audio/buzto/courtyard-seek-bird-tap-replay.mp3";
import buztoSeekMooseReplay from "@/assets/audio/buzto/courtyard-seek-moose-tap-replay.mp3";
import buztoSeekDrumReplay from "@/assets/audio/buzto/courtyard-seek-drum-tap-replay.mp3";
import buztoSeekBinocularsReplay from "@/assets/audio/buzto/courtyard-seek-binoculars-tap-replay.mp3";
import buztoSeekBubbleTeaReplay from "@/assets/audio/buzto/courtyard-seek-bubble-tea-tap-replay.mp3";
import buztoSeekMuscleReplay from "@/assets/audio/buzto/courtyard-seek-muscle-tap-replay.mp3";
import buztoSeekPenguinReplay from "@/assets/audio/buzto/courtyard-seek-penguin-tap-replay.mp3";
import buztoSeekVacuumReplay from "@/assets/audio/buzto/courtyard-seek-vacuum-tap-replay.mp3";
import buztoSeekCactusReplay from "@/assets/audio/buzto/courtyard-seek-cactus-tap-replay.mp3";
import buztoSeekSingingReplay from "@/assets/audio/buzto/courtyard-seek-singing-tap-replay.mp3";
import buztoSeekSnakeReplay from "@/assets/audio/buzto/courtyard-seek-snake-tap-replay.mp3";
import buztoSeekCalendarReplay from "@/assets/audio/buzto/courtyard-seek-calendar-tap-replay.mp3";
import buztoSeekThumbsUpReplay from "@/assets/audio/buzto/courtyard-seek-thumbs-up-tap-replay.mp3";
import buztoSeekStrawberryReplay from "@/assets/audio/buzto/courtyard-seek-strawberry-tap-replay.mp3";
import buztoSeekUmbrellaReplay from "@/assets/audio/buzto/courtyard-seek-umbrella-tap-replay.mp3";
import buztoSeekNestReplay from "@/assets/audio/buzto/courtyard-seek-nest-tap-replay.mp3";
import buztoSeekGooseReplay from "@/assets/audio/buzto/courtyard-seek-goose-tap-replay.mp3";
import buztoSeekShoeReplay from "@/assets/audio/buzto/courtyard-seek-shoe-tap-replay.mp3";
import buztoSeekPrayingReplay from "@/assets/audio/buzto/courtyard-seek-praying-tap-replay.mp3";
import buztoSeekFishtailReplay from "@/assets/audio/buzto/courtyard-seek-fishtail-tap-replay.mp3";
import buztoSeekWaistReplay from "@/assets/audio/buzto/courtyard-seek-waist-tap-replay.mp3";
import buztoSeekHandReplay from "@/assets/audio/buzto/courtyard-seek-hand-tap-replay.mp3";
import buztoSeekHelmetReplay from "@/assets/audio/buzto/courtyard-seek-helmet-tap-replay.mp3";
import buztoSeekStretchReplay from "@/assets/audio/buzto/courtyard-seek-stretch-tap-replay.mp3";
import buztoSeekStarfruitReplay from "@/assets/audio/buzto/courtyard-seek-starfruit-tap-replay.mp3";
import buztoSeekBeeReplay from "@/assets/audio/buzto/courtyard-seek-bee-tap-replay.mp3";
import buztoSeekEarsReplay from "@/assets/audio/buzto/courtyard-seek-ears-tap-replay.mp3";
import buztoSeekToothbrushReplay from "@/assets/audio/buzto/courtyard-seek-toothbrush-tap-replay.mp3";
import buztoSeekTurtleReplay from "@/assets/audio/buzto/courtyard-seek-turtle-tap-replay.mp3";
import buztoSeekFishbowlReplay from "@/assets/audio/buzto/courtyard-seek-fishbowl-tap-replay.mp3";
import mimiNoMoreCards from "@/assets/audio/mimi/courtyard-no-more-cards.mp3";
import mimiReshuffleLook from "@/assets/audio/mimi/courtyard-reshuffle-look.mp3";
import mimiMagicCards from "@/assets/audio/mimi/courtyard-magic-cards.mp3";
import mimiMeetCard from "@/assets/audio/mimi/courtyard-meet-card.mp3";
import mimiSeekCupFound from "@/assets/audio/mimi/courtyard-seek-cup-found.mp3";
import mimiSeekCupIntro from "@/assets/audio/mimi/courtyard-seek-cup-intro.mp3";
import mimiSeekCupReaction from "@/assets/audio/mimi/courtyard-seek-cup-reaction.mp3";
import mimiSeekDoorFound from "@/assets/audio/mimi/courtyard-seek-door-found.mp3";
import mimiSeekDoorIntro from "@/assets/audio/mimi/courtyard-seek-door-intro.mp3";
import mimiSeekDoorReaction from "@/assets/audio/mimi/courtyard-seek-door-reaction.mp3";
import mimiSeekGlowHint from "@/assets/audio/mimi/courtyard-seek-glow-hint.mp3";
import mimiSeekSproutFound from "@/assets/audio/mimi/courtyard-seek-sprout-found.mp3";
import mimiSeekSproutIntro from "@/assets/audio/mimi/courtyard-seek-sprout-intro.mp3";
import mimiSeekSproutReaction from "@/assets/audio/mimi/courtyard-seek-sprout-reaction.mp3";
import mimiSeekTryAgain from "@/assets/audio/mimi/courtyard-seek-try-again.mp3";
import mimiSymbolA from "@/assets/audio/mimi/zhuyin-symbol-a.mp3";
import mimiSymbolB from "@/assets/audio/mimi/zhuyin-symbol-b.mp3";
import mimiSymbolM from "@/assets/audio/mimi/zhuyin-symbol-m.mp3";
import mimiWindScattered from "@/assets/audio/mimi/courtyard-wind-scattered.mp3";
import mimiSeekGrandmaFound from "@/assets/audio/mimi/courtyard-seek-grandma-found.mp3";
import mimiSeekGrandmaIntro from "@/assets/audio/mimi/courtyard-seek-grandma-intro.mp3";
import mimiSeekGrandmaReaction from "@/assets/audio/mimi/courtyard-seek-grandma-reaction.mp3";
import mimiSymbolP from "@/assets/audio/mimi/zhuyin-symbol-p.mp3";
import mimiSeekSpilledCupFound from "@/assets/audio/mimi/courtyard-seek-spilled-cup-found.mp3";
import mimiSeekSpilledCupIntro from "@/assets/audio/mimi/courtyard-seek-spilled-cup-intro.mp3";
import mimiSeekSpilledCupReaction from "@/assets/audio/mimi/courtyard-seek-spilled-cup-reaction.mp3";
import mimiSymbolF from "@/assets/audio/mimi/zhuyin-symbol-f.mp3";
import mimiSeekKnifeFound from "@/assets/audio/mimi/courtyard-seek-knife-found.mp3";
import mimiSeekKnifeIntro from "@/assets/audio/mimi/courtyard-seek-knife-intro.mp3";
import mimiSeekKnifeReaction from "@/assets/audio/mimi/courtyard-seek-knife-reaction.mp3";
import mimiSymbolD from "@/assets/audio/mimi/zhuyin-symbol-d.mp3";
import mimiSeekSoccerFound from "@/assets/audio/mimi/courtyard-seek-soccer-found.mp3";
import mimiSeekSoccerIntro from "@/assets/audio/mimi/courtyard-seek-soccer-intro.mp3";
import mimiSeekSoccerReaction from "@/assets/audio/mimi/courtyard-seek-soccer-reaction.mp3";
import mimiSymbolT from "@/assets/audio/mimi/zhuyin-symbol-t.mp3";
import mimiSeekBirdFound from "@/assets/audio/mimi/courtyard-seek-bird-found.mp3";
import mimiSeekBirdIntro from "@/assets/audio/mimi/courtyard-seek-bird-intro.mp3";
import mimiSeekBirdReaction from "@/assets/audio/mimi/courtyard-seek-bird-reaction.mp3";
import mimiSymbolN from "@/assets/audio/mimi/zhuyin-symbol-n.mp3";
import mimiSeekMooseFound from "@/assets/audio/mimi/courtyard-seek-moose-found.mp3";
import mimiSeekMooseIntro from "@/assets/audio/mimi/courtyard-seek-moose-intro.mp3";
import mimiSeekMooseReaction from "@/assets/audio/mimi/courtyard-seek-moose-reaction.mp3";
import mimiSymbolL from "@/assets/audio/mimi/zhuyin-symbol-l.mp3";
import mimiSeekDrumFound from "@/assets/audio/mimi/courtyard-seek-drum-found.mp3";
import mimiSeekDrumIntro from "@/assets/audio/mimi/courtyard-seek-drum-intro.mp3";
import mimiSeekDrumReaction from "@/assets/audio/mimi/courtyard-seek-drum-reaction.mp3";
import mimiSymbolG from "@/assets/audio/mimi/zhuyin-symbol-g.mp3";
import mimiSeekBinocularsFound from "@/assets/audio/mimi/courtyard-seek-binoculars-found.mp3";
import mimiSeekBinocularsIntro from "@/assets/audio/mimi/courtyard-seek-binoculars-intro.mp3";
import mimiSeekBinocularsReaction from "@/assets/audio/mimi/courtyard-seek-binoculars-reaction.mp3";
import mimiSymbolK from "@/assets/audio/mimi/zhuyin-symbol-k.mp3";
import mimiSeekBubbleTeaFound from "@/assets/audio/mimi/courtyard-seek-bubble-tea-found.mp3";
import mimiSeekBubbleTeaIntro from "@/assets/audio/mimi/courtyard-seek-bubble-tea-intro.mp3";
import mimiSeekBubbleTeaReaction from "@/assets/audio/mimi/courtyard-seek-bubble-tea-reaction.mp3";
import mimiSymbolH from "@/assets/audio/mimi/zhuyin-symbol-h.mp3";
import mimiSeekMuscleFound from "@/assets/audio/mimi/courtyard-seek-muscle-found.mp3";
import mimiSeekMuscleIntro from "@/assets/audio/mimi/courtyard-seek-muscle-intro.mp3";
import mimiSeekMuscleReaction from "@/assets/audio/mimi/courtyard-seek-muscle-reaction.mp3";
import mimiSymbolJ from "@/assets/audio/mimi/zhuyin-symbol-j.mp3";
import mimiSeekPenguinFound from "@/assets/audio/mimi/courtyard-seek-penguin-found.mp3";
import mimiSeekPenguinIntro from "@/assets/audio/mimi/courtyard-seek-penguin-intro.mp3";
import mimiSeekPenguinReaction from "@/assets/audio/mimi/courtyard-seek-penguin-reaction.mp3";
import mimiSymbolQ from "@/assets/audio/mimi/zhuyin-symbol-q.mp3";
import mimiSeekVacuumFound from "@/assets/audio/mimi/courtyard-seek-vacuum-found.mp3";
import mimiSeekVacuumIntro from "@/assets/audio/mimi/courtyard-seek-vacuum-intro.mp3";
import mimiSeekVacuumReaction from "@/assets/audio/mimi/courtyard-seek-vacuum-reaction.mp3";
import mimiSymbolX from "@/assets/audio/mimi/zhuyin-symbol-x.mp3";
import mimiSeekCactusFound from "@/assets/audio/mimi/courtyard-seek-cactus-found.mp3";
import mimiSeekCactusIntro from "@/assets/audio/mimi/courtyard-seek-cactus-intro.mp3";
import mimiSeekCactusReaction from "@/assets/audio/mimi/courtyard-seek-cactus-reaction.mp3";
import mimiSymbolZh from "@/assets/audio/mimi/zhuyin-symbol-zh.mp3";
import mimiSeekSingingFound from "@/assets/audio/mimi/courtyard-seek-singing-found.mp3";
import mimiSeekSingingIntro from "@/assets/audio/mimi/courtyard-seek-singing-intro.mp3";
import mimiSeekSingingReaction from "@/assets/audio/mimi/courtyard-seek-singing-reaction.mp3";
import mimiSymbolCh from "@/assets/audio/mimi/zhuyin-symbol-ch.mp3";
import mimiSeekSnakeFound from "@/assets/audio/mimi/courtyard-seek-snake-found.mp3";
import mimiSeekSnakeIntro from "@/assets/audio/mimi/courtyard-seek-snake-intro.mp3";
import mimiSeekSnakeReaction from "@/assets/audio/mimi/courtyard-seek-snake-reaction.mp3";
import mimiSymbolSh from "@/assets/audio/mimi/zhuyin-symbol-sh.mp3";
import mimiSeekCalendarFound from "@/assets/audio/mimi/courtyard-seek-calendar-found.mp3";
import mimiSeekCalendarIntro from "@/assets/audio/mimi/courtyard-seek-calendar-intro.mp3";
import mimiSeekCalendarReaction from "@/assets/audio/mimi/courtyard-seek-calendar-reaction.mp3";
import mimiSymbolR from "@/assets/audio/mimi/zhuyin-symbol-r.mp3";
import mimiSeekThumbsUpFound from "@/assets/audio/mimi/courtyard-seek-thumbs-up-found.mp3";
import mimiSeekThumbsUpIntro from "@/assets/audio/mimi/courtyard-seek-thumbs-up-intro.mp3";
import mimiSeekThumbsUpReaction from "@/assets/audio/mimi/courtyard-seek-thumbs-up-reaction.mp3";
import mimiSymbolZ from "@/assets/audio/mimi/zhuyin-symbol-z.mp3";
import mimiSeekStrawberryFound from "@/assets/audio/mimi/courtyard-seek-strawberry-found.mp3";
import mimiSeekStrawberryIntro from "@/assets/audio/mimi/courtyard-seek-strawberry-intro.mp3";
import mimiSeekStrawberryReaction from "@/assets/audio/mimi/courtyard-seek-strawberry-reaction.mp3";
import mimiSymbolC from "@/assets/audio/mimi/zhuyin-symbol-c.mp3";
import mimiSeekUmbrellaFound from "@/assets/audio/mimi/courtyard-seek-umbrella-found.mp3";
import mimiSeekUmbrellaIntro from "@/assets/audio/mimi/courtyard-seek-umbrella-intro.mp3";
import mimiSeekUmbrellaReaction from "@/assets/audio/mimi/courtyard-seek-umbrella-reaction.mp3";
import mimiSymbolS from "@/assets/audio/mimi/zhuyin-symbol-s.mp3";
import mimiSeekNestFound from "@/assets/audio/mimi/courtyard-seek-nest-found.mp3";
import mimiSeekNestIntro from "@/assets/audio/mimi/courtyard-seek-nest-intro.mp3";
import mimiSeekNestReaction from "@/assets/audio/mimi/courtyard-seek-nest-reaction.mp3";
import mimiSymbolO from "@/assets/audio/mimi/zhuyin-symbol-o.mp3";
import mimiSeekGooseFound from "@/assets/audio/mimi/courtyard-seek-goose-found.mp3";
import mimiSeekGooseIntro from "@/assets/audio/mimi/courtyard-seek-goose-intro.mp3";
import mimiSeekGooseReaction from "@/assets/audio/mimi/courtyard-seek-goose-reaction.mp3";
import mimiSymbolE from "@/assets/audio/mimi/zhuyin-symbol-e.mp3";
import mimiSeekShoeFound from "@/assets/audio/mimi/courtyard-seek-shoe-found.mp3";
import mimiSeekShoeIntro from "@/assets/audio/mimi/courtyard-seek-shoe-intro.mp3";
import mimiSeekShoeReaction from "@/assets/audio/mimi/courtyard-seek-shoe-reaction.mp3";
import mimiSymbolYe from "@/assets/audio/mimi/zhuyin-symbol-ye.mp3";
import mimiSeekPrayingFound from "@/assets/audio/mimi/courtyard-seek-praying-found.mp3";
import mimiSeekPrayingIntro from "@/assets/audio/mimi/courtyard-seek-praying-intro.mp3";
import mimiSeekPrayingReaction from "@/assets/audio/mimi/courtyard-seek-praying-reaction.mp3";
import mimiSymbolAi from "@/assets/audio/mimi/zhuyin-symbol-ai.mp3";
import mimiSeekFishtailFound from "@/assets/audio/mimi/courtyard-seek-fishtail-found.mp3";
import mimiSeekFishtailIntro from "@/assets/audio/mimi/courtyard-seek-fishtail-intro.mp3";
import mimiSeekFishtailReaction from "@/assets/audio/mimi/courtyard-seek-fishtail-reaction.mp3";
import mimiSymbolEi from "@/assets/audio/mimi/zhuyin-symbol-ei.mp3";
import mimiSeekWaistFound from "@/assets/audio/mimi/courtyard-seek-waist-found.mp3";
import mimiSeekWaistIntro from "@/assets/audio/mimi/courtyard-seek-waist-intro.mp3";
import mimiSeekWaistReaction from "@/assets/audio/mimi/courtyard-seek-waist-reaction.mp3";
import mimiSymbolAo from "@/assets/audio/mimi/zhuyin-symbol-ao.mp3";
import mimiSeekHandFound from "@/assets/audio/mimi/courtyard-seek-hand-found.mp3";
import mimiSeekHandIntro from "@/assets/audio/mimi/courtyard-seek-hand-intro.mp3";
import mimiSeekHandReaction from "@/assets/audio/mimi/courtyard-seek-hand-reaction.mp3";
import mimiSymbolOu from "@/assets/audio/mimi/zhuyin-symbol-ou.mp3";
import mimiSeekHelmetFound from "@/assets/audio/mimi/courtyard-seek-helmet-found.mp3";
import mimiSeekHelmetIntro from "@/assets/audio/mimi/courtyard-seek-helmet-intro.mp3";
import mimiSeekHelmetReaction from "@/assets/audio/mimi/courtyard-seek-helmet-reaction.mp3";
import mimiSymbolAn from "@/assets/audio/mimi/zhuyin-symbol-an.mp3";
import mimiSeekStretchFound from "@/assets/audio/mimi/courtyard-seek-stretch-found.mp3";
import mimiSeekStretchIntro from "@/assets/audio/mimi/courtyard-seek-stretch-intro.mp3";
import mimiSeekStretchReaction from "@/assets/audio/mimi/courtyard-seek-stretch-reaction.mp3";
import mimiSymbolEn from "@/assets/audio/mimi/zhuyin-symbol-en.mp3";
import mimiSeekStarfruitFound from "@/assets/audio/mimi/courtyard-seek-starfruit-found.mp3";
import mimiSeekStarfruitIntro from "@/assets/audio/mimi/courtyard-seek-starfruit-intro.mp3";
import mimiSeekStarfruitReaction from "@/assets/audio/mimi/courtyard-seek-starfruit-reaction.mp3";
import mimiSymbolAng from "@/assets/audio/mimi/zhuyin-symbol-ang.mp3";
import mimiSeekBeeFound from "@/assets/audio/mimi/courtyard-seek-bee-found.mp3";
import mimiSeekBeeIntro from "@/assets/audio/mimi/courtyard-seek-bee-intro.mp3";
import mimiSeekBeeReaction from "@/assets/audio/mimi/courtyard-seek-bee-reaction.mp3";
import mimiSymbolEng from "@/assets/audio/mimi/zhuyin-symbol-eng.mp3";
import mimiSeekEarsFound from "@/assets/audio/mimi/courtyard-seek-ears-found.mp3";
import mimiSeekEarsIntro from "@/assets/audio/mimi/courtyard-seek-ears-intro.mp3";
import mimiSeekEarsReaction from "@/assets/audio/mimi/courtyard-seek-ears-reaction.mp3";
import mimiSymbolEr from "@/assets/audio/mimi/zhuyin-symbol-er.mp3";
import mimiSeekToothbrushFound from "@/assets/audio/mimi/courtyard-seek-toothbrush-found.mp3";
import mimiSeekToothbrushIntro from "@/assets/audio/mimi/courtyard-seek-toothbrush-intro.mp3";
import mimiSeekToothbrushReaction from "@/assets/audio/mimi/courtyard-seek-toothbrush-reaction.mp3";
import mimiSymbolYi from "@/assets/audio/mimi/zhuyin-symbol-yi.mp3";
import mimiSeekTurtleFound from "@/assets/audio/mimi/courtyard-seek-turtle-found.mp3";
import mimiSeekTurtleIntro from "@/assets/audio/mimi/courtyard-seek-turtle-intro.mp3";
import mimiSeekTurtleReaction from "@/assets/audio/mimi/courtyard-seek-turtle-reaction.mp3";
import mimiSymbolWu from "@/assets/audio/mimi/zhuyin-symbol-wu.mp3";
import mimiSeekFishbowlFound from "@/assets/audio/mimi/courtyard-seek-fishbowl-found.mp3";
import mimiSeekFishbowlIntro from "@/assets/audio/mimi/courtyard-seek-fishbowl-intro.mp3";
import mimiSeekFishbowlReaction from "@/assets/audio/mimi/courtyard-seek-fishbowl-reaction.mp3";
import mimiSymbolYu from "@/assets/audio/mimi/zhuyin-symbol-yu.mp3";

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
  "buzto-courtyard-three-cards-here": buztoThreeCardsHere,
  "buzto-courtyard-swap-card": buztoSwapCard,
  "mimi-courtyard-reshuffle-look": mimiReshuffleLook,
  "mimi-courtyard-seek-cup-reaction": mimiSeekCupReaction,
  "mimi-courtyard-seek-cup-intro": mimiSeekCupIntro,
  "mimi-courtyard-seek-cup-found": mimiSeekCupFound,
  "buzto-courtyard-seek-cup-tap-replay": buztoSeekCupReplay,
  "mimi-courtyard-seek-door-reaction": mimiSeekDoorReaction,
  "mimi-courtyard-seek-door-intro": mimiSeekDoorIntro,
  "mimi-courtyard-seek-door-found": mimiSeekDoorFound,
  "buzto-courtyard-seek-door-tap-replay": buztoSeekDoorReplay,
  "mimi-courtyard-seek-sprout-reaction": mimiSeekSproutReaction,
  "mimi-courtyard-seek-sprout-intro": mimiSeekSproutIntro,
  "mimi-courtyard-seek-sprout-found": mimiSeekSproutFound,
  "buzto-courtyard-seek-sprout-tap-replay": buztoSeekSproutReplay,
  "mimi-courtyard-seek-try-again": mimiSeekTryAgain,
  "mimi-courtyard-seek-glow-hint": mimiSeekGlowHint,
  "mimi-zhuyin-symbol-b": mimiSymbolB,
  "mimi-zhuyin-symbol-m": mimiSymbolM,
  "mimi-zhuyin-symbol-a": mimiSymbolA,
  "mimi-courtyard-seek-grandma-reaction": mimiSeekGrandmaReaction,
  "mimi-courtyard-seek-grandma-intro": mimiSeekGrandmaIntro,
  "mimi-courtyard-seek-grandma-found": mimiSeekGrandmaFound,
  "buzto-courtyard-seek-grandma-tap-replay": buztoSeekGrandmaReplay,
  "mimi-zhuyin-symbol-p": mimiSymbolP,
  "mimi-courtyard-seek-spilled-cup-reaction": mimiSeekSpilledCupReaction,
  "mimi-courtyard-seek-spilled-cup-intro": mimiSeekSpilledCupIntro,
  "mimi-courtyard-seek-spilled-cup-found": mimiSeekSpilledCupFound,
  "buzto-courtyard-seek-spilled-cup-tap-replay": buztoSeekSpilledCupReplay,
  "mimi-zhuyin-symbol-f": mimiSymbolF,
  "mimi-courtyard-seek-knife-reaction": mimiSeekKnifeReaction,
  "mimi-courtyard-seek-knife-intro": mimiSeekKnifeIntro,
  "mimi-courtyard-seek-knife-found": mimiSeekKnifeFound,
  "buzto-courtyard-seek-knife-tap-replay": buztoSeekKnifeReplay,
  "mimi-zhuyin-symbol-d": mimiSymbolD,
  "mimi-courtyard-seek-soccer-reaction": mimiSeekSoccerReaction,
  "mimi-courtyard-seek-soccer-intro": mimiSeekSoccerIntro,
  "mimi-courtyard-seek-soccer-found": mimiSeekSoccerFound,
  "buzto-courtyard-seek-soccer-tap-replay": buztoSeekSoccerReplay,
  "mimi-zhuyin-symbol-t": mimiSymbolT,
  "mimi-courtyard-seek-bird-reaction": mimiSeekBirdReaction,
  "mimi-courtyard-seek-bird-intro": mimiSeekBirdIntro,
  "mimi-courtyard-seek-bird-found": mimiSeekBirdFound,
  "buzto-courtyard-seek-bird-tap-replay": buztoSeekBirdReplay,
  "mimi-zhuyin-symbol-n": mimiSymbolN,
  "mimi-courtyard-seek-moose-reaction": mimiSeekMooseReaction,
  "mimi-courtyard-seek-moose-intro": mimiSeekMooseIntro,
  "mimi-courtyard-seek-moose-found": mimiSeekMooseFound,
  "buzto-courtyard-seek-moose-tap-replay": buztoSeekMooseReplay,
  "mimi-zhuyin-symbol-l": mimiSymbolL,
  "mimi-courtyard-seek-drum-reaction": mimiSeekDrumReaction,
  "mimi-courtyard-seek-drum-intro": mimiSeekDrumIntro,
  "mimi-courtyard-seek-drum-found": mimiSeekDrumFound,
  "buzto-courtyard-seek-drum-tap-replay": buztoSeekDrumReplay,
  "mimi-zhuyin-symbol-g": mimiSymbolG,
  "mimi-courtyard-seek-binoculars-reaction": mimiSeekBinocularsReaction,
  "mimi-courtyard-seek-binoculars-intro": mimiSeekBinocularsIntro,
  "mimi-courtyard-seek-binoculars-found": mimiSeekBinocularsFound,
  "buzto-courtyard-seek-binoculars-tap-replay": buztoSeekBinocularsReplay,
  "mimi-zhuyin-symbol-k": mimiSymbolK,
  "mimi-courtyard-seek-bubble-tea-reaction": mimiSeekBubbleTeaReaction,
  "mimi-courtyard-seek-bubble-tea-intro": mimiSeekBubbleTeaIntro,
  "mimi-courtyard-seek-bubble-tea-found": mimiSeekBubbleTeaFound,
  "buzto-courtyard-seek-bubble-tea-tap-replay": buztoSeekBubbleTeaReplay,
  "mimi-zhuyin-symbol-h": mimiSymbolH,
  "mimi-courtyard-seek-muscle-reaction": mimiSeekMuscleReaction,
  "mimi-courtyard-seek-muscle-intro": mimiSeekMuscleIntro,
  "mimi-courtyard-seek-muscle-found": mimiSeekMuscleFound,
  "buzto-courtyard-seek-muscle-tap-replay": buztoSeekMuscleReplay,
  "mimi-zhuyin-symbol-j": mimiSymbolJ,
  "mimi-courtyard-seek-penguin-reaction": mimiSeekPenguinReaction,
  "mimi-courtyard-seek-penguin-intro": mimiSeekPenguinIntro,
  "mimi-courtyard-seek-penguin-found": mimiSeekPenguinFound,
  "buzto-courtyard-seek-penguin-tap-replay": buztoSeekPenguinReplay,
  "mimi-zhuyin-symbol-q": mimiSymbolQ,
  "mimi-courtyard-seek-vacuum-reaction": mimiSeekVacuumReaction,
  "mimi-courtyard-seek-vacuum-intro": mimiSeekVacuumIntro,
  "mimi-courtyard-seek-vacuum-found": mimiSeekVacuumFound,
  "buzto-courtyard-seek-vacuum-tap-replay": buztoSeekVacuumReplay,
  "mimi-zhuyin-symbol-x": mimiSymbolX,
  "mimi-courtyard-seek-cactus-reaction": mimiSeekCactusReaction,
  "mimi-courtyard-seek-cactus-intro": mimiSeekCactusIntro,
  "mimi-courtyard-seek-cactus-found": mimiSeekCactusFound,
  "buzto-courtyard-seek-cactus-tap-replay": buztoSeekCactusReplay,
  "mimi-zhuyin-symbol-zh": mimiSymbolZh,
  "mimi-courtyard-seek-singing-reaction": mimiSeekSingingReaction,
  "mimi-courtyard-seek-singing-intro": mimiSeekSingingIntro,
  "mimi-courtyard-seek-singing-found": mimiSeekSingingFound,
  "buzto-courtyard-seek-singing-tap-replay": buztoSeekSingingReplay,
  "mimi-zhuyin-symbol-ch": mimiSymbolCh,
  "mimi-courtyard-seek-snake-reaction": mimiSeekSnakeReaction,
  "mimi-courtyard-seek-snake-intro": mimiSeekSnakeIntro,
  "mimi-courtyard-seek-snake-found": mimiSeekSnakeFound,
  "buzto-courtyard-seek-snake-tap-replay": buztoSeekSnakeReplay,
  "mimi-zhuyin-symbol-sh": mimiSymbolSh,
  "mimi-courtyard-seek-calendar-reaction": mimiSeekCalendarReaction,
  "mimi-courtyard-seek-calendar-intro": mimiSeekCalendarIntro,
  "mimi-courtyard-seek-calendar-found": mimiSeekCalendarFound,
  "buzto-courtyard-seek-calendar-tap-replay": buztoSeekCalendarReplay,
  "mimi-zhuyin-symbol-r": mimiSymbolR,
  "mimi-courtyard-seek-thumbs-up-reaction": mimiSeekThumbsUpReaction,
  "mimi-courtyard-seek-thumbs-up-intro": mimiSeekThumbsUpIntro,
  "mimi-courtyard-seek-thumbs-up-found": mimiSeekThumbsUpFound,
  "buzto-courtyard-seek-thumbs-up-tap-replay": buztoSeekThumbsUpReplay,
  "mimi-zhuyin-symbol-z": mimiSymbolZ,
  "mimi-courtyard-seek-strawberry-reaction": mimiSeekStrawberryReaction,
  "mimi-courtyard-seek-strawberry-intro": mimiSeekStrawberryIntro,
  "mimi-courtyard-seek-strawberry-found": mimiSeekStrawberryFound,
  "buzto-courtyard-seek-strawberry-tap-replay": buztoSeekStrawberryReplay,
  "mimi-zhuyin-symbol-c": mimiSymbolC,
  "mimi-courtyard-seek-umbrella-reaction": mimiSeekUmbrellaReaction,
  "mimi-courtyard-seek-umbrella-intro": mimiSeekUmbrellaIntro,
  "mimi-courtyard-seek-umbrella-found": mimiSeekUmbrellaFound,
  "buzto-courtyard-seek-umbrella-tap-replay": buztoSeekUmbrellaReplay,
  "mimi-zhuyin-symbol-s": mimiSymbolS,
  "mimi-courtyard-seek-nest-reaction": mimiSeekNestReaction,
  "mimi-courtyard-seek-nest-intro": mimiSeekNestIntro,
  "mimi-courtyard-seek-nest-found": mimiSeekNestFound,
  "buzto-courtyard-seek-nest-tap-replay": buztoSeekNestReplay,
  "mimi-zhuyin-symbol-o": mimiSymbolO,
  "mimi-courtyard-seek-goose-reaction": mimiSeekGooseReaction,
  "mimi-courtyard-seek-goose-intro": mimiSeekGooseIntro,
  "mimi-courtyard-seek-goose-found": mimiSeekGooseFound,
  "buzto-courtyard-seek-goose-tap-replay": buztoSeekGooseReplay,
  "mimi-zhuyin-symbol-e": mimiSymbolE,
  "mimi-courtyard-seek-shoe-reaction": mimiSeekShoeReaction,
  "mimi-courtyard-seek-shoe-intro": mimiSeekShoeIntro,
  "mimi-courtyard-seek-shoe-found": mimiSeekShoeFound,
  "buzto-courtyard-seek-shoe-tap-replay": buztoSeekShoeReplay,
  "mimi-zhuyin-symbol-ye": mimiSymbolYe,
  "mimi-courtyard-seek-praying-reaction": mimiSeekPrayingReaction,
  "mimi-courtyard-seek-praying-intro": mimiSeekPrayingIntro,
  "mimi-courtyard-seek-praying-found": mimiSeekPrayingFound,
  "buzto-courtyard-seek-praying-tap-replay": buztoSeekPrayingReplay,
  "mimi-zhuyin-symbol-ai": mimiSymbolAi,
  "mimi-courtyard-seek-fishtail-reaction": mimiSeekFishtailReaction,
  "mimi-courtyard-seek-fishtail-intro": mimiSeekFishtailIntro,
  "mimi-courtyard-seek-fishtail-found": mimiSeekFishtailFound,
  "buzto-courtyard-seek-fishtail-tap-replay": buztoSeekFishtailReplay,
  "mimi-zhuyin-symbol-ei": mimiSymbolEi,
  "mimi-courtyard-seek-waist-reaction": mimiSeekWaistReaction,
  "mimi-courtyard-seek-waist-intro": mimiSeekWaistIntro,
  "mimi-courtyard-seek-waist-found": mimiSeekWaistFound,
  "buzto-courtyard-seek-waist-tap-replay": buztoSeekWaistReplay,
  "mimi-zhuyin-symbol-ao": mimiSymbolAo,
  "mimi-courtyard-seek-hand-reaction": mimiSeekHandReaction,
  "mimi-courtyard-seek-hand-intro": mimiSeekHandIntro,
  "mimi-courtyard-seek-hand-found": mimiSeekHandFound,
  "buzto-courtyard-seek-hand-tap-replay": buztoSeekHandReplay,
  "mimi-zhuyin-symbol-ou": mimiSymbolOu,
  "mimi-courtyard-seek-helmet-reaction": mimiSeekHelmetReaction,
  "mimi-courtyard-seek-helmet-intro": mimiSeekHelmetIntro,
  "mimi-courtyard-seek-helmet-found": mimiSeekHelmetFound,
  "buzto-courtyard-seek-helmet-tap-replay": buztoSeekHelmetReplay,
  "mimi-zhuyin-symbol-an": mimiSymbolAn,
  "mimi-courtyard-seek-stretch-reaction": mimiSeekStretchReaction,
  "mimi-courtyard-seek-stretch-intro": mimiSeekStretchIntro,
  "mimi-courtyard-seek-stretch-found": mimiSeekStretchFound,
  "buzto-courtyard-seek-stretch-tap-replay": buztoSeekStretchReplay,
  "mimi-zhuyin-symbol-en": mimiSymbolEn,
  "mimi-courtyard-seek-starfruit-reaction": mimiSeekStarfruitReaction,
  "mimi-courtyard-seek-starfruit-intro": mimiSeekStarfruitIntro,
  "mimi-courtyard-seek-starfruit-found": mimiSeekStarfruitFound,
  "buzto-courtyard-seek-starfruit-tap-replay": buztoSeekStarfruitReplay,
  "mimi-zhuyin-symbol-ang": mimiSymbolAng,
  "mimi-courtyard-seek-bee-reaction": mimiSeekBeeReaction,
  "mimi-courtyard-seek-bee-intro": mimiSeekBeeIntro,
  "mimi-courtyard-seek-bee-found": mimiSeekBeeFound,
  "buzto-courtyard-seek-bee-tap-replay": buztoSeekBeeReplay,
  "mimi-zhuyin-symbol-eng": mimiSymbolEng,
  "mimi-courtyard-seek-ears-reaction": mimiSeekEarsReaction,
  "mimi-courtyard-seek-ears-intro": mimiSeekEarsIntro,
  "mimi-courtyard-seek-ears-found": mimiSeekEarsFound,
  "buzto-courtyard-seek-ears-tap-replay": buztoSeekEarsReplay,
  "mimi-zhuyin-symbol-er": mimiSymbolEr,
  "mimi-courtyard-seek-toothbrush-reaction": mimiSeekToothbrushReaction,
  "mimi-courtyard-seek-toothbrush-intro": mimiSeekToothbrushIntro,
  "mimi-courtyard-seek-toothbrush-found": mimiSeekToothbrushFound,
  "buzto-courtyard-seek-toothbrush-tap-replay": buztoSeekToothbrushReplay,
  "mimi-zhuyin-symbol-yi": mimiSymbolYi,
  "mimi-courtyard-seek-turtle-reaction": mimiSeekTurtleReaction,
  "mimi-courtyard-seek-turtle-intro": mimiSeekTurtleIntro,
  "mimi-courtyard-seek-turtle-found": mimiSeekTurtleFound,
  "buzto-courtyard-seek-turtle-tap-replay": buztoSeekTurtleReplay,
  "mimi-zhuyin-symbol-wu": mimiSymbolWu,
  "mimi-courtyard-seek-fishbowl-reaction": mimiSeekFishbowlReaction,
  "mimi-courtyard-seek-fishbowl-intro": mimiSeekFishbowlIntro,
  "mimi-courtyard-seek-fishbowl-found": mimiSeekFishbowlFound,
  "buzto-courtyard-seek-fishbowl-tap-replay": buztoSeekFishbowlReplay,
  "mimi-zhuyin-symbol-yu": mimiSymbolYu,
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

/** Seek segment state (US-069 S3). The seek segment runs its own
 *  line sequence — reaction, intro, wrong-tap feedback, found,
 *  guide — so the bubble follows seekLine while it is active. */
type SeekPhase =
  | "reaction"
  | "intro"
  | "seeking"
  | "feedback"
  | "found"
  | "guide"
  | "done";
interface SeekLine {
  speakerId: string;
  text: string;
  audioKey?: string;
}
const seekPhase = ref<SeekPhase>("reaction");
const seekLine = ref<SeekLine | null>(null);
const seekWrongs = ref(0);
const seekGlow = ref(false);
const seekFound = ref(false);
/** The swap-card line is playing; both end-state buttons stay
 *  disabled until the swap lands back on the pick segment. */
const swapSpeaking = ref(false);

/** A choice segment's side line (lead-in or reshuffle line)
 *  currently on the bubble; the option cards stay untappable
 *  while one plays. leadInState tracks the lead-in across the
 *  card-settle wait: "waiting" until the cards land, "playing"
 *  while it speaks, "done" once the prompt takes over. */
const transientLine = ref<SeekLine | null>(null);
const leadInState = ref<"waiting" | "playing" | "done">("done");
const reshuffleSpeaking = ref(false);

/** The symbol the child picked earlier, resolved through the
 *  choice record the seek segment names. */
const seekSymbol = computed(() => {
  const segment = current.value?.segment;
  if (!segment || segment.type !== "seek") return null;
  const optionId = records.value[segment.fromRecord];
  if (!optionId) return null;
  for (const { segment: candidate } of located.value.values()) {
    if (candidate.type !== "choice") continue;
    const option = candidate.options.find((o) => o.id === optionId);
    if (option) {
      return (
        zhuyinSymbolByCardKey.get(vocabularyKeyOrSelf(option.pictureId)) ??
        null
      );
    }
  }
  return null;
});

/** A picked card without seek data or without its corner-free
 *  artwork is a data error and fails loudly, naming the card —
 *  there is no fallback card or hotspot (owner rule). */
const seekError = computed<string | null>(() => {
  const segment = current.value?.segment;
  if (!segment || segment.type !== "seek") return null;
  const symbol = seekSymbol.value;
  if (!symbol) {
    return `找不到先前選的符號（record "${segment.fromRecord}"）`;
  }
  if (!symbol.seek) {
    return `符號 ${symbol.glyph} 還沒有 S3 尋找資料（熱區與錄音）`;
  }
  if (!layerPictures[symbol.seek.plainCardKey]) {
    return `未登記的無角標卡圖：${symbol.seek.plainCardKey}`;
  }
  return null;
});

const bubbleText = computed(() => {
  const segment = current.value?.segment;
  if (segment?.type === "seek" && seekLine.value) return seekLine.value.text;
  if (segment?.type === "choice" && transientLine.value) {
    return transientLine.value.text;
  }
  return message.value ?? segmentText.value;
});
const bubbleSpeaker = computed(() => {
  const segment = current.value?.segment;
  if (segment?.type === "choice" && transientLine.value) {
    return (
      speakerNames[vocabularyKeyOrSelf(transientLine.value.speakerId)] ?? ""
    );
  }
  if (segment?.type === "seek" && seekLine.value) {
    return speakerNames[vocabularyKeyOrSelf(seekLine.value.speakerId)] ?? "";
  }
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

/** Batches are dealt when the choice segment is entered, not
 *  derived: D06 deals a random three each visit, so the deal is
 *  state, reshuffled on every entry (goTo and mount both call
 *  dealBatches). The reshuffle button then walks the dealt
 *  batches in order until they run out. */
const dealtBatches = ref<ChoiceSegment["options"][]>([]);
const dealtSegmentId = ref<string | null>(null);

function dealBatches() {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return;
  const optionByCardKey = new Map(
    item.segment.options.map((o) => [vocabularyKeyOrSelf(o.pictureId), o]),
  );
  const symbols = item.segment.options
    .map((o) => zhuyinSymbolByCardKey.get(vocabularyKeyOrSelf(o.pictureId)))
    .filter((symbol) => symbol !== undefined);
  dealtBatches.value = dealZhuyinBatches(symbols).map((batch) =>
    batch
      .map((symbol) => optionByCardKey.get(symbol.cardKey!))
      .filter((option) => option !== undefined),
  );
  dealtSegmentId.value = item.segment.id;
  batchIndex.value = 0;
}

const batches = computed(() => {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return [];
  return dealtSegmentId.value === item.segment.id ? dealtBatches.value : [];
});

// A script that starts on the choice segment deals during setup,
// so the first render already shows the batch; later entries
// deal through goTo.
dealBatches();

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

function fillSeekTemplate(template: string): string {
  const symbol = seekSymbol.value;
  if (!symbol?.seek) return template;
  return template
    .replaceAll("{glyph}", symbol.glyph)
    .replaceAll("{word}", symbol.seek.word);
}

/** Every line start bumps this. A line that ends as failed
 *  because a NEWER line superseded it (useSpeech cancels the old
 *  recording when a new one starts) must not act on its ending —
 *  neither arm the tap-to-replay recovery nor advance a line
 *  chain: the newer line owns the flow. Only a line that failed
 *  while still current (autoplay refused it) arms the recovery,
 *  and only a line that was not superseded advances its chain. */
let lineGeneration = 0;

function playSeekLine(line: SeekLine, after?: () => void) {
  const generation = ++lineGeneration;
  seekLine.value = line;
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
function playTransientLine(line: SeekLine, after?: () => void) {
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

/** The pick scene's cards have landed: a choice with a lead-in
 *  plays it now, and the prompt (and tappable cards) follow only
 *  once it finishes. */
function onCardsSettled() {
  const item = current.value;
  if (!item || item.segment.type !== "choice" || !item.segment.leadIn) {
    return;
  }
  if (leadInState.value !== "waiting") return;
  leadInState.value = "playing";
  const leadIn = item.segment.leadIn;
  playTransientLine(
    { speakerId: leadIn.speaker, text: leadIn.text, audioKey: leadIn.audio },
    () => {
      leadInState.value = "done";
      speakSegment();
    },
  );
}

function startSeek() {
  const item = current.value;
  if (!item || item.segment.type !== "seek" || seekError.value) return;
  const segment = item.segment;
  const symbol = seekSymbol.value!;
  const seek = symbol.seek!;
  seekPhase.value = "reaction";
  seekWrongs.value = 0;
  seekGlow.value = false;
  seekFound.value = false;
  playSeekLine(
    {
      speakerId: segment.speaker,
      text: seek.reactionText,
      audioKey: seek.reactionAudio,
    },
    () => {
      seekPhase.value = "intro";
      playSeekLine(
        {
          speakerId: segment.speaker,
          text: fillSeekTemplate(segment.introTemplate),
          audioKey: seek.introAudio,
        },
        () => {
          seekPhase.value = "seeking";
        },
      );
    },
  );
}

function seekIntroLine(): SeekLine {
  const segment = current.value!.segment as SeekSegment;
  return {
    speakerId: segment.speaker,
    text: fillSeekTemplate(segment.introTemplate),
    audioKey: seekSymbol.value!.seek!.introAudio,
  };
}

function tapSeekWrong() {
  const item = current.value;
  if (!item || item.segment.type !== "seek" || seekPhase.value !== "seeking") {
    return;
  }
  const segment = item.segment;
  seekWrongs.value += 1;
  seekPhase.value = "feedback";
  if (seekWrongs.value === 1) {
    playSeekLine(
      {
        speakerId: segment.speaker,
        text: segment.wrongOnceText,
        audioKey: segment.wrongOnceAudio,
      },
      () => {
        seekLine.value = seekIntroLine();
        seekPhase.value = "seeking";
      },
    );
  } else {
    seekGlow.value = true;
    playSeekLine(
      {
        speakerId: segment.speaker,
        text: segment.wrongTwiceText,
        audioKey: segment.wrongTwiceAudio,
      },
      () => {
        seekLine.value = seekIntroLine();
        seekPhase.value = "seeking";
      },
    );
  }
}

function tapSeekHotspot() {
  const item = current.value;
  if (!item || item.segment.type !== "seek" || seekPhase.value !== "seeking") {
    return;
  }
  const segment = item.segment;
  const seek = seekSymbol.value!.seek!;
  seekFound.value = true;
  seekPhase.value = "found";
  playSeekLine(
    {
      speakerId: segment.speaker,
      text: fillSeekTemplate(segment.foundTemplate),
      audioKey: seek.foundAudio,
    },
    () => {
      seekPhase.value = "guide";
      playSeekLine(
        {
          speakerId: segment.guideSpeaker,
          text: fillSeekTemplate(segment.guideTemplate),
          audioKey: seek.guideAudio,
        },
        () => {
          seekPhase.value = "done";
        },
      );
    },
  );
}

function replaySeekSymbol() {
  const seek = seekSymbol.value?.seek;
  if (!seek || !seekFound.value) return;
  const url = lineAudio[seek.symbolAudio];
  if (!url) {
    console.error(`未登記的台詞音檔：${seek.symbolAudio}`);
    return;
  }
  void speech.speak({ kind: "recording", url }).catch(() => {});
}

/** Parent action in the seek done state (US-083, design
 *  2026-12-25): put the learned card back and pick a new one.
 *  The seek segment's swapLine plays first (Buzto narrates the
 *  swap), then the flow returns to the choice segment that
 *  recorded fromRecord — goTo re-deals its batches, so the
 *  dropped card is neither excluded nor guaranteed, and the
 *  pick record is cleared first: the card keeps no progress
 *  and a re-pick starts its seek from the top. A seek segment
 *  without a swapLine has no button, and a fromRecord no choice
 *  segment recorded is a data error, reported loudly. */
function swapCard() {
  const item = current.value;
  if (!item || item.segment.type !== "seek") return;
  if (seekPhase.value !== "done" || swapSpeaking.value) return;
  const segment = item.segment;
  const line = segment.swapLine;
  if (!line) return;
  const target = [...located.value.values()].find(
    ({ segment: candidate }) =>
      candidate.type === "choice" && candidate.recordAs === segment.fromRecord,
  );
  if (!target) {
    console.error(
      `找不到記錄「${segment.fromRecord}」的選卡段落，無法換一張卡`,
    );
    return;
  }
  swapSpeaking.value = true;
  playSeekLine(
    { speakerId: line.speaker, text: line.text, audioKey: line.audio },
    () => {
      swapSpeaking.value = false;
      const rest = { ...records.value };
      delete rest[segment.fromRecord];
      records.value = rest;
      pickedPictureId.value = null;
      goTo(target.segment.id);
    },
  );
}

function speakSegment() {
  const item = current.value;
  if (!item) return;
  lineDone.value = false;
  message.value = null;
  const segment = item.segment;
  if (segment.type === "seek") {
    seekLine.value = null;
    startSeek();
    return;
  }
  if (
    segment.type === "choice" &&
    segment.leadIn &&
    leadInState.value !== "done"
  ) {
    // The lead-in goes first (onCardsSettled plays it once the
    // cards land); the prompt waits for it to finish.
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
  currentId.value = id;
  dealBatches();
  batchIndex.value = 0;
  parentListOpen.value = false;
  seekLine.value = null;
  transientLine.value = null;
  reshuffleSpeaking.value = false;
  armCardSettle();
  speakSegment();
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

function armCardSettle() {
  // Entering the pick scene: the characters are already at
  // their new spots; the cards fly in after them and become
  // tappable only once they settle (design revision 2026-12-23:
  // do not crowd the move and the flight into one moment).
  clearTimeout(settleTimer);
  const segment = current.value?.segment;
  leadInState.value =
    segment?.type === "choice" && segment.leadIn ? "waiting" : "done";
  cardsSettled.value = segment?.type !== "choice";
  if (!cardsSettled.value) {
    settleTimer = setTimeout(() => {
      cardsSettled.value = true;
      onCardsSettled();
    }, 950);
  }
}

function pick(optionId: string) {
  const item = current.value;
  if (!item || item.segment.type !== "choice") return;
  if (transientLine.value) return;
  const option = item.segment.options.find((o) => o.id === optionId);
  if (!option) return;
  records.value = { ...records.value, [item.segment.recordAs]: option.id };
  pickedPictureId.value = option.pictureId;
  if (typeof option.next === "string") goTo(option.next);
}

function reshuffle() {
  if (reshuffleSpeaking.value) return;
  if (batchIndex.value < batches.value.length - 1) {
    const segment = current.value?.segment;
    if (segment?.type === "choice" && segment.reshuffleLine) {
      // Mimi announces the swap before the new cards land; with
      // no next batch this line stays silent and the reshuffle
      // goes straight to its no-more-cards message below.
      reshuffleSpeaking.value = true;
      const line = segment.reshuffleLine;
      playTransientLine(
        { speakerId: line.speaker, text: line.text, audioKey: line.audio },
        () => {
          batchIndex.value += 1;
          reshuffleSpeaking.value = false;
        },
      );
      return;
    }
    batchIndex.value += 1;
    return;
  }
  // No next batch: the cards stay and Mimi says so — the same
  // rule as the mailbox reshuffle running out (US-066/US-069).
  message.value = "沒有其他卡片了，從這幾張挑一張吧！";
  lineDone.value = false;
  lineGeneration += 1;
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
  clearTimeout(settleTimer);
});

/** Every picture this script can show: scene backgrounds and
 *  layers, plus — for a pick-a-symbol choice — every option's
 *  card and the plain (corner-free) variant the seek segment
 *  shows after a pick. Preloading them at mount means a
 *  reshuffle swaps between cached pictures instead of waiting
 *  on cold fetches batch by batch. */
function scriptPictureUrls(): string[] {
  const urls = new Set<string>();
  const addPicture = (key: string) => {
    const picture = layerPictures[key];
    if (picture) urls.add(picture.src);
  };
  for (const scene of props.script.scenes) {
    const background =
      layerBackgrounds[vocabularyKeyOrSelf(scene.backgroundId)];
    if (background) urls.add(background.src);
    for (const layer of scene.layers ?? []) {
      if (layer.kind === "character") {
        const pose =
          characterPosePictures[vocabularyKeyOrSelf(layer.id)]?.[
            layer.pose ?? ""
          ];
        if (pose) urls.add(pose.src);
      } else {
        addPicture(vocabularyKeyOrSelf(layer.id));
      }
    }
  }
  for (const { segment } of located.value.values()) {
    if (segment.type !== "choice") continue;
    for (const option of segment.options) {
      addPicture(vocabularyKeyOrSelf(option.pictureId));
      const symbol = zhuyinSymbolByCardKey.get(
        vocabularyKeyOrSelf(option.pictureId),
      );
      if (symbol?.seek) addPicture(symbol.seek.plainCardKey);
    }
  }
  return [...urls];
}

onMounted(() => {
  if (!layerError.value && !seekError.value) {
    preloadImageUrls(scriptPictureUrls());
  }
  armCardSettle();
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
          :disabled="!cardsSettled || !!transientLine"
          :style="{
            left: `${[29, 50, 71][visibleOptions.findIndex((o) => o.pictureId === layer.id)] ?? layer.x}%`,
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
    <div
      v-if="current.segment.type === 'seek' && seekSymbol?.seek && !seekError"
      class="layered-seek"
    >
      <div class="seek-glyph-card" aria-hidden="true">
        <span>{{ seekSymbol.glyph }}</span>
      </div>
      <div class="seek-image-card">
        <img
          :src="layerPictures[seekSymbol.seek.plainCardKey].src"
          :alt="layerPictures[seekSymbol.seek.plainCardKey].label"
        />
        <button
          type="button"
          class="seek-card-tap"
          aria-label="點卡片找符號"
          @click="tapSeekWrong"
        ></button>
        <button
          type="button"
          class="seek-hotspot"
          :class="{
            'seek-hotspot--glow': seekGlow && !seekFound,
            'seek-hotspot--found': seekFound,
          }"
          :style="{
            left: `${seekSymbol.seek.hotspot.x}%`,
            top: `${seekSymbol.seek.hotspot.y}%`,
            width: `${seekSymbol.seek.hotspot.w}%`,
            height: `${seekSymbol.seek.hotspot.h}%`,
          }"
          :aria-label="`符號藏在${seekSymbol.seek.word}的這裡`"
          @click="tapSeekHotspot"
        ></button>
        <button
          v-if="seekFound"
          type="button"
          class="seek-revealed-glyph"
          :style="{
            left: `${seekSymbol.seek.reveal.x}%`,
            top: `${seekSymbol.seek.reveal.y}%`,
          }"
          aria-label="點符號再聽一次"
          @click="replaySeekSymbol"
        >
          <span
            class="seek-revealed-glyph__inner"
            :style="{
              transform: `scale(${seekSymbol.seek.revealScaleX ?? 1}, ${seekSymbol.seek.revealScaleY ?? 1})`,
            }"
            >{{ seekSymbol.glyph }}</span
          >
        </button>
      </div>
    </div>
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
    <div v-if="current.segment.type === 'choice'" class="layered-pick-bar">
      <button
        type="button"
        class="capsule"
        :disabled="reshuffleSpeaking"
        @click="reshuffle"
      >
        換一批
      </button>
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

/* Parent control area (US-083): top-right under the map button,
   away from the child's bottom-right end-state buttons. */
.layered-parent-bar {
  position: absolute;
  right: 2%;
  top: 10%;
  display: flex;
  gap: 0.6rem;
}

/* S3 seek: glyph card and image card side by side, same height,
   the pair is the scene's focus; characters stay at the edges
   from the pick scene. Card boxes keep the artwork's 4:5 aspect
   so hotspot percentages map onto the picture itself. */
.layered-seek {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.seek-glyph-card,
.seek-image-card {
  position: absolute;
  top: 46%;
  height: 52%;
  aspect-ratio: 4 / 5;
  transform: translate(-50%, -50%);
  pointer-events: auto;
}

.seek-image-card {
  left: 62%;
}

.seek-glyph-card {
  left: 31%;
  background: #fdf6ec;
  border: 3px solid #b4552d;
  border-radius: 6% / 5%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 18px rgba(91, 58, 34, 0.25);
}

.seek-glyph-card span {
  font-family: "Noto Serif TC", "Noto Serif CJK TC", serif;
  font-weight: 900;
  color: #a5482d;
  font-size: calc(min(100vw, 177.78dvh) * 0.16);
  line-height: 1;
}

.seek-image-card img {
  width: 100%;
  height: 100%;
  display: block;
}

.seek-card-tap,
.seek-hotspot {
  position: absolute;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
}

.seek-card-tap {
  inset: 0;
  width: 100%;
  height: 100%;
}

.seek-hotspot {
  border-radius: 18%;
}

.seek-hotspot--glow {
  box-shadow:
    0 0 0 3px rgba(255, 190, 80, 0.9),
    0 0 26px 12px rgba(255, 190, 80, 0.55);
  animation: seek-glow-pulse 1.2s ease-in-out infinite;
}

.seek-hotspot--found {
  background: rgba(255, 200, 90, 0.35);
  box-shadow: 0 0 0 3px rgba(255, 190, 80, 0.9);
}

@keyframes seek-glow-pulse {
  0%,
  100% {
    box-shadow:
      0 0 0 3px rgba(255, 190, 80, 0.9),
      0 0 18px 8px rgba(255, 190, 80, 0.4);
  }
  50% {
    box-shadow:
      0 0 0 3px rgba(255, 190, 80, 0.9),
      0 0 30px 14px rgba(255, 190, 80, 0.65);
  }
}

.seek-revealed-glyph {
  position: absolute;
  transform: translate(-50%, -50%);
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  font-family: "Noto Serif TC", "Noto Serif CJK TC", serif;
  font-weight: 900;
  color: #a5482d;
  font-size: calc(min(100vw, 177.78dvh) * 0.072);
  line-height: 1;
  text-shadow:
    0 0 6px #fdf6ec,
    0 0 14px #fdf6ec;
  animation: seek-reveal 0.6s ease-out;
}
.seek-revealed-glyph__inner {
  display: inline-block;
}

@keyframes seek-reveal {
  from {
    opacity: 0;
    scale: 0.3;
  }
  to {
    opacity: 1;
    scale: 1;
  }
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
