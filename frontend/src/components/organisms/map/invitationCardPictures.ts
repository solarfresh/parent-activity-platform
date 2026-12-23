import cardBoxPicture from "@/assets/school/card-box.webp";
import mimiWavePicture from "@/assets/character/mimi/wave.webp";
import { characterKeys as characterIds, propKeys as propIds } from "@/constants/vocabularyKeys";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";

/**
 * Invitation-card picture registry (US-066 T05): sender and
 * representative-prop artwork keyed by vocabulary UUID, the same
 * registration pattern as situationPictures. A sender or prop
 * without artwork yet falls back to the generic card picture
 * instead of disappearing, so publishing a situation never waits
 * on frontend artwork. The zhuyin on the card box is baked into
 * its picture (no replacement needed); the invitation text stays
 * HTML in the card component.
 */
const senderPictures: Record<string, string> = {
  // 咪咪 (the cat from the park episode, now a school classmate)
  [characterIds.cat]: mimiWavePicture,
};

const propPictures: Record<string, string> = {
  // 符號卡盒 with one ㄇ card left, the rest blown away
  [propIds.symbolCardBox]: cardBoxPicture,
};

export function senderPictureFor(senderId: string | null): string | null {
  if (senderId === null) return null;
  return senderPictures[vocabularyKeyOrSelf(senderId)] ?? null;
}

export function propPictureFor(propId: string | null): string | null {
  if (propId === null) return null;
  return propPictures[vocabularyKeyOrSelf(propId)] ?? null;
}
