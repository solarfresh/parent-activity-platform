/**
 * Line audio registry (US-080 T03): maps each script line's
 * audioKey to its bundled mp3. Data only — playback lives in
 * the layered player and its segment modules.
 */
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

export const lineAudio: Record<string, string> = {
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

/** The one place a recording key resolves to its URL
 *  (US-093): the recording capability is optional — callers
 *  consult this only for a line whose data carries an audio
 *  key, and a line without one never touches the registry.
 *  An unregistered key is a script error: it is reported
 *  loudly, naming the key, and the caller falls back to
 *  computer voice so the child is never stuck. */
export function lineAudioUrl(audioKey: string): string | undefined {
  const url = lineAudio[audioKey];
  if (!url) {
    console.error(`未登記的台詞音檔：${audioKey}`);
  }
  return url;
}
