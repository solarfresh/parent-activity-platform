import type { SceneLayer } from "@/interfaces/flow";
import { catalogKeyOf, catalogKeyOrSelf } from "@/state/catalog";
import { audioUrl } from "@/state/mediaAudio";
import { pictureLabel, pictureUrl } from "@/state/mediaPictures";

/**
 * Playback media resolution (US-098 T03): the rules that turn
 * what a script names into the catalog media URL the player
 * shows or plays. The state layer only holds the catalog and
 * its generic lookups (an item key plus a media name); which
 * item and which name a given script reference means is a
 * playback rule, so it lives here in the services layer —
 * audio and pictures under the same roof, so the two media
 * kinds cannot drift into inconsistent resolution shapes.
 *
 * Every lookup stays strict: a reference the catalog does not
 * carry throws naming the item and the media, never a silent
 * substitute.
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
