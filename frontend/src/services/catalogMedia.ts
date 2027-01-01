import type { SceneLayer } from "@/interfaces/flow";
import {
  catalogHasMedia,
  catalogKeyOf,
  catalogKeyOrSelf,
} from "@/state/catalog";
import { audioUrl } from "@/state/mediaAudio";
import { pictureLabel, pictureUrl } from "@/state/mediaPictures";

/**
 * Catalog media resolution (US-098 T03): the rules that turn
 * what a script or a card names into the catalog media URL a
 * surface shows or plays. The state layer only holds the
 * catalog and its generic lookups (an item key plus a media
 * name); which item and which name a given reference means is
 * an application rule, so it lives here in the services layer —
 * audio and pictures under the same roof, and every surface
 * resolves through this service instead of reaching into the
 * state lookups itself, so the media kinds cannot drift into
 * inconsistent resolution shapes.
 *
 * Playback lookups stay strict: a reference the catalog does
 * not carry throws naming the item and the media, never a
 * silent substitute. The two invitation-card functions at the
 * bottom are the one deliberate exception (see their note).
 */

/** A line's recording hangs on its speaker's catalog item
 *  under the line's audio key (US-098 tracker, decision D05 —
 *  placement 甲案）. */
export function recordingUrl(speakerId: string, audioKey: string): string {
  return audioUrl(catalogKeyOf(speakerId), audioKey);
}

/** The catalog reference a single-picture item is shown by:
 *  backgrounds and picture items carry their picture under
 *  the one fixed name "image" (US-079). */
export function imageRefById(id: string): { key: string; name: string } {
  return { key: catalogKeyOrSelf(id), name: "image" };
}

/** The picture (source and label) of a catalog item keyed
 *  directly — the seek segment's reference card shape. */
export function singlePicture(key: string): { src: string; label: string } {
  return { src: pictureUrl(key, "image"), label: pictureLabel(key, "image") };
}

/** The picture (source and label) of a single-picture item
 *  named by catalog id: scene backgrounds, a picked option's
 *  card. */
export function singlePictureById(id: string): { src: string; label: string } {
  return singlePicture(imageRefById(id).key);
}

/** The catalog reference a scene layer resolves to: character
 *  layers show the pose named on the layer, picture layers
 *  the item's single "image" picture. */
export function layerPictureRef(layer: SceneLayer): {
  key: string;
  name: string;
} {
  return layer.kind === "character"
    ? { key: catalogKeyOrSelf(layer.id), name: layer.pose ?? "" }
    : imageRefById(layer.id);
}

export function layerPictureUrl(layer: SceneLayer): string {
  const ref = layerPictureRef(layer);
  return pictureUrl(ref.key, ref.name);
}

/** The catalog reference of a keyed item's single picture. */
export function imageRef(key: string): { key: string; name: string } {
  return { key, name: "image" };
}

/** A referenced picture's URL when the catalog carries it,
 *  else null — for collection passes (preloading) that skip
 *  what is missing because the load validation has already
 *  reported it. */
export function carriedPictureUrl(ref: {
  key: string;
  name: string;
}): string | null {
  return catalogHasMedia(ref.key, ref.name)
    ? pictureUrl(ref.key, ref.name)
    : null;
}

/** Whether a keyed item carries its single "image" picture —
 *  the seek module's registration check. */
export function singlePictureCarried(key: string): boolean {
  return catalogHasMedia(key, "image");
}

/** The recording a catalog item carries under the one fixed
 *  name "audio" — a dialogue item's own line recording, the
 *  audio counterpart of singlePicture. */
export function singleAudio(key: string): string {
  return audioUrl(key, "audio");
}

/** Whether a keyed item carries its fixed-name "audio"
 *  recording at all: a dialogue item may be created before
 *  its recording lands, so presence is a question consumers
 *  ask before resolving. */
export function singleAudioCarried(key: string): boolean {
  return catalogHasMedia(key, "audio");
}

/**
 * Invitation-card pictures (moved here from the molecules
 * helper, US-098 T03 — resolution is uniform through this
 * service): the sender shows the character's "wave" pose
 * media, the representative prop the item's "image" media.
 *
 * Transitional by design (US-079 D07): a sender or prop
 * without a picture yet leaves that layer out instead of
 * failing — the tolerance lives ONLY in these two functions,
 * which check the held catalog data first; the playback
 * lookups above stay strict. The tolerance exists because
 * invitation fields may be set before artwork exists
 * (US-068); US-100 (invitation picture required-at-publish
 * validation) removes these functions and the card goes back
 * to strict.
 */
export function senderPictureFor(senderId: string | null): string | null {
  if (senderId === null) return null;
  const key = catalogKeyOrSelf(senderId);
  return catalogHasMedia(key, "wave") ? pictureUrl(key, "wave") : null;
}

export function propPictureFor(propId: string | null): string | null {
  if (propId === null) return null;
  return carriedPictureUrl(imageRef(catalogKeyOrSelf(propId)));
}
