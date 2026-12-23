/**
 * UUID identifiers for the vocabulary and situations this frontend
 * knows by name. Ids are UUIDs so they cannot be guessed from a
 * readable slug; human-readable text lives in name/title/label
 * fields (registry labels, bubbleSpeaker, situation title). Script
 * documents and the API carry these UUIDs; this file is the one
 * place that binds them to names the code can read. Adding a
 * picture/background/effect means adding its id here and its
 * registry entry; the script data shape does not change.
 */

/** LearningSituation ids. Display title: eggTartTransformation = 小兔子做點心給媽媽. */
export const situationIds = {
  eggTartTransformation: "b89cabbd-36a9-5039-b0a0-46a0c274b9c3",
  lookThenAsk: "08530b3e-197f-5066-95f1-5516b3541aa0",
} as const;

/** Location ids. Display names: home = 家, park = 公園. The town
 *  map placement registry keys on these UUIDs, so renaming a place
 *  in the backend seed does not drop its dedicated marker. */
export const locationIds = {
  home: "12fbc506-ccf9-5dd0-9259-2151ccc3f03b",
  park: "06da6c51-5a7e-5ff8-aa8d-dee21f68df8a",
  school: "8bc719ee-116e-4b65-83f7-61f3f1f4bb40",
} as const;

/** Character vocabulary ids (display names in bubbleSpeaker). */
export const characterIds = {
  rabbit: "695fc148-450a-5b82-8196-79acaf99b8b9",
  mother: "6efbda8e-f0f4-5871-ae13-2a842f4d35ab",
  bear: "8c94005b-6d02-5eb5-97b8-0d1a2aa5c8d9",
  cat: "32123945-e527-5ff6-b5aa-a470087a3885",
} as const;

/** Background vocabulary ids (labels in sceneBackgrounds). */
export const backgroundIds = {
  kitchen: "b06edc92-45bc-5153-a9b9-5c660301dbe6",
  garden: "87ae0b06-8689-5d6b-b211-d5602efa2452",
  park: "5c024db2-86ea-5bd6-b6f1-5594e15d49b7",
  courtyardTree: "eea283ca-f73e-464b-aba5-de833cdd687f",
} as const;

/** Zhuyin anchor-card picture ids (US-069): one card per symbol,
 *  anchor image without the symbol (S1/S2), symbol variants join
 *  when their scenes land. */
export const zhuyinCardIds = {
  blank: "a4550396-1e04-41fc-aae3-76dee23bfe8d",
  cup: "87c3202f-44aa-4b25-8063-0b29ac0d4db6",
  door: "48ed7c6e-5c57-436a-9c2a-e75f4639bdf1",
  sprout: "b1c3df4f-226a-4e1e-af95-0806db14bc15",
} as const;

/** Stage-mode vocabulary ids; sceneStageMode maps them to palettes. */
export const stageModeIds = {
  warm: "6c4b8930-7746-5b50-91d9-d472f7fc27cc",
  cool: "87101a7f-c9fd-5378-92a2-512c5fa2debd",
  magic: "728d5670-c5d2-5598-bcd8-f17ce85a8543",
  garden: "791e3adf-d557-55be-92bf-77ec40481ee1",
} as const;

/** Effect vocabulary ids (rendering in EffectLayer). */
export const effectIds = {
  slogan: "08d04c67-4a08-55db-bd8b-02a1de803947",
  hearts: "c5a6a551-d469-567b-b279-79ab40ccaa84",
  confetti: "fe0a43ba-4484-50df-b136-a190e04e3d7b",
  snow: "1efdc6ea-585d-5e01-be56-308660c9f041",
  heat: "4422c7ec-4794-575b-b26c-eed567aa6ce3",
} as const;

/** Action vocabulary ids; state mapping turns them into component actions. */
export const actionIds = {
  stirring: "46bf4512-6daa-583a-83e3-9345c9de4945",
  happy: "081c3597-5972-5909-af20-9119c067e7d1",
  eating: "32646584-1833-523f-8b4d-dc8fe367bf9d",
  waving: "b74b6e56-82d8-555b-a092-13cf6781546e",
  pointing: "d8f43cdd-3ad8-58c0-a71f-b292a5161add",
  receiving: "ca3da334-fcd0-5fc6-b3d1-06b3eefaffd8",
  clapping: "a074e2ad-78de-5f21-84cd-03e389ba1221",
  sitting: "131e6fee-2b59-5cc0-8db2-2dd0f9acc5c2",
  coveringEars: "c71d03c1-5a46-536e-a474-00d0aaa655f7",
  tired: "179b1786-17fa-5a30-9e1b-31ff2a508686",
} as const;

/** Prop vocabulary ids (labels and drawings in propPictures). milk/juice are registered pictures without vocabulary rows yet (US-036). */
export const propIds = {
  eggTart: "ff416774-58ff-5e71-a187-3598d074625a",
  symbolCardBox: "398b9c49-8323-4f99-a10e-1543d2310661",
  milkCustard: "f96a97c3-50ea-5002-bbec-4e69efd5732a",
  oven: "c9467bcd-7b78-56c6-8891-77c4a74ba006",
  refrigerator: "40e88b00-7d8b-5239-80b8-1d26b98bf3b9",
  strawberrySauce: "65fde6d0-3a5e-58bb-be4b-7050a2a3d956",
  caramelSauce: "83c338a2-5269-5538-8cb7-89c43c268a79",
  milk: "f53dcfc2-4708-5193-b5cb-0e3e21e798f9",
  juice: "c690d707-8021-5415-9978-92b6616239fe",
  outfitApron: "104fff6c-4eae-508a-99d1-c418476a529e",
  outfitDress: "ed2f0684-fddc-5b80-845c-8a4fee935695",
  outfitOveralls: "5ea834fd-9f7d-59a3-bc1c-0d753a32ab62",
  barleyTea: "1aff3ffb-598c-5a88-9c12-4090d73d3961",
  blackTea: "52154593-3ef6-5aad-b9ef-8325d6afe37b",
  mixingBowl: "af86680e-e7f6-5f44-98d0-321002308377",
  dome: "e8dda2de-ff4d-5eb2-97dd-47d150ffaa37",
  plate: "9e79c7f2-6793-5e55-9ebf-6d67641fda60",
  rabbit: "2627f331-2774-56d6-8d68-91bbd1fa462c",
  snack: "ddec6c63-8922-5464-8dc6-10e8c6753e36",
  platedSnack: "758e177a-d931-5e53-b82e-db39374073b0",
  ball: "a9c0868f-4c3a-5912-89f5-39c10094015f",
  grabBall: "ee686c50-16cc-5aca-b2da-b891cd9b62fd",
  waveHand: "9c5e505c-8780-50d9-82f4-446116bd345e",
  shout: "48cfbd82-3254-5efc-8229-2a0a156c1789",
  ask: "4e9aeea3-5d8e-5c0f-851c-5f7265dc10d7",
  walkAway: "be2f7643-3393-5eb4-b532-18ad74f6e823",
  ignore: "115abb5f-90a5-5cb9-a441-6dac5e7cbe46",
  greetMove: "d8df1dea-27f2-5ea7-a0e9-39b9125670ef",
  hideBall: "eb679a45-cf0d-5a94-88c9-dbe816b66122",
  keepThrow: "33c10fe5-ce4f-5fe6-8a4a-69d129ce639e",
  shoutWake: "94cafede-52b4-54c8-95d8-6377c486e874",
  sitTogether: "50b60e4f-89a9-57fe-8f49-05a9e5bee830",
  outfitHeart: "7faac5a6-5b97-509d-ade2-54385e6200cf",
  outfitStar: "2d958dcd-4d63-54fa-9dc0-dd479b4d431e",
} as const;
