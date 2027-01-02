import type { SceneLayer, ScriptScene } from "@/interfaces/flow";
import { catalogEntryOf, catalogKeyOf } from "@/state/catalog";

/**
 * The presented height of one scene layer, percent of the stage
 * (A20 / US-109 T03). A layer that writes its height presents at
 * that height, as every current layer does. A layer without one
 * derives it: the item's baseHeight (its height in world units)
 * converted by the scene's framingScale. The derivation is the
 * A20 presented size — computed at the point of use, never
 * stored — and every missing input is a named error naming the
 * scene, the layer and the item, never a default height.
 */
export function layerHeight(scene: ScriptScene, layer: SceneLayer): number {
  if (layer.height !== undefined) {
    if (typeof layer.height !== "number" || !(layer.height > 0)) {
      throw new Error(
        `scene ${scene.id}: layer ${layer.id} height must be a ` +
          "positive number",
      );
    }
    return layer.height;
  }
  const scale = scene.framingScale;
  if (typeof scale !== "number" || !(scale > 0)) {
    throw new Error(
      `scene ${scene.id}: layer ${layer.id} carries no height and ` +
        "the scene carries no framingScale to derive one from",
    );
  }
  const key = catalogKeyOf(layer.id);
  const baseHeight = catalogEntryOf(key).data["baseHeight"];
  if (typeof baseHeight !== "number" || !(baseHeight > 0)) {
    throw new Error(
      `scene ${scene.id}: layer ${layer.id} carries no height and ` +
        `item ${key} carries no baseHeight to derive one from`,
    );
  }
  return baseHeight * scale;
}
