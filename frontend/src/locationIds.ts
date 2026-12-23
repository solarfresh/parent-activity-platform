/**
 * LearningSituation and Location ids this frontend knows by name.
 * These are content/place rows, not vocabulary: situations are
 * addressed by id in routes, and the town map placement registry
 * keys on location UUIDs so renaming a place in the backend seed
 * does not drop its dedicated marker. Vocabulary ids are NOT
 * listed here — vocabulary binds by key (vocabularyKeys.ts) via
 * the catalog (state/vocabularyCatalog.ts).
 */
export const situationIds = {
  eggTartTransformation: "b89cabbd-36a9-5039-b0a0-46a0c274b9c3",
  lookThenAsk: "08530b3e-197f-5066-95f1-5516b3541aa0",
} as const;

/** Location ids. Display names: home = 家, park = 公園, school = 學校. */
export const locationIds = {
  home: "12fbc506-ccf9-5dd0-9259-2151ccc3f03b",
  park: "06da6c51-5a7e-5ff8-aa8d-dee21f68df8a",
  school: "8bc719ee-116e-4b65-83f7-61f3f1f4bb40",
} as const;
