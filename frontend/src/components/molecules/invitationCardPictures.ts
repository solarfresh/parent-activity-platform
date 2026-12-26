import { catalogHasMedia, catalogKeyOrSelf } from "@/state/catalog";
import { pictureUrl } from "@/state/mediaPictures";

/**
 * Invitation-card pictures from the catalog (US-079 T06): the
 * sender shows the character's "wave" pose media, the
 * representative prop the item's "image" media, both served by
 * the backend through the catalog API.
 *
 * Transitional by design (US-079 D07): a sender or prop without
 * a picture yet leaves that layer out instead of failing — the
 * tolerance lives ONLY in this local helper, which checks the
 * held catalog data first; pictureUrl itself stays strict, and
 * state grows no nullable lookup. The tolerance exists because
 * invitation fields may be set before artwork exists (US-068);
 * US-100 (invitation picture required-at-publish validation)
 * removes this helper whole and the card goes back to strict.
 */
export function senderPictureFor(senderId: string | null): string | null {
  if (senderId === null) return null;
  const key = catalogKeyOrSelf(senderId);
  return catalogHasMedia(key, "wave") ? pictureUrl(key, "wave") : null;
}

export function propPictureFor(propId: string | null): string | null {
  if (propId === null) return null;
  const key = catalogKeyOrSelf(propId);
  return catalogHasMedia(key, "image") ? pictureUrl(key, "image") : null;
}
