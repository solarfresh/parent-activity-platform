/**
 * Stable vocabulary keys: the human-readable names the backend
 * vocabulary table owns (VocabularyItem.key) and the frontend
 * picture registries bind to. Scripts and the API carry UUIDs;
 * the vocabulary catalog (state/vocabularyCatalog) resolves a
 * UUID to its key, and registries key on the key, so adding a
 * vocabulary item never means copying a UUID into the frontend.
 */
export const characterKeys = {
  rabbit: "character-buzto",
  mother: "character-rabbit-mom",
  bear: "character-bear",
  cat: "character-mimi",
} as const;

export const backgroundKeys = {
  kitchen: "background-kitchen",
  garden: "background-garden",
  park: "background-park",
  courtyardTree: "background-courtyard-tree",
} as const;

export const zhuyinCardKeys = {
  blank: "prop-blank-card",
  cup: "prop-zhuyin-card-cup",
  door: "prop-zhuyin-card-door",
  sprout: "prop-zhuyin-card-sprout",
} as const;

export const stageModeKeys = {
  warm: "stage-warm",
  cool: "stage-cool",
  magic: "stage-magic",
  garden: "stage-garden",
} as const;

export const effectKeys = {
  slogan: "effect-chant",
  hearts: "effect-hearts",
  confetti: "effect-confetti",
  snow: "effect-snow",
  heat: "effect-steam",
} as const;

export const actionKeys = {
  stirring: "action-stir",
  happy: "action-happy",
  eating: "action-eat",
  waving: "action-wave",
  pointing: "action-point",
  receiving: "action-catch",
  clapping: "action-clap",
  sitting: "action-sit",
  coveringEars: "action-cover-ears",
  tired: "action-tired",
} as const;

export const propKeys = {
  eggTart: "prop-egg-tart",
  symbolCardBox: "prop-symbol-card-box",
  milkCustard: "prop-panna-cotta",
  oven: "prop-oven",
  refrigerator: "prop-fridge",
  strawberrySauce: "prop-strawberry-sauce",
  caramelSauce: "prop-caramel-sauce",
  milk: "prop-milk",
  juice: "prop-juice",
  outfitApron: "prop-apron",
  outfitDress: "prop-pink-dress",
  outfitOveralls: "prop-overalls",
  barleyTea: "prop-barley-tea",
  blackTea: "prop-black-tea",
  mixingBowl: "prop-mixing-bowl",
  dome: "prop-lid",
  plate: "prop-plate",
  rabbit: "prop-rabbit",
  snack: "prop-snack",
  platedSnack: "prop-snack-plated",
  ball: "prop-ball",
  grabBall: "prop-run-in-grab-ball",
  waveHand: "prop-wave-wait",
  shout: "prop-shout-stop",
  ask: "prop-ask",
  walkAway: "prop-turn-away",
  ignore: "prop-ignore-her",
  greetMove: "prop-greet-move",
  hideBall: "prop-hide-ball",
  keepThrow: "prop-keep-throwing",
  shoutWake: "prop-shout-wake",
  sitTogether: "prop-sit-with-her",
  outfitHeart: "prop-red-heart-shirt",
  outfitStar: "prop-blue-star-shirt",
} as const;
