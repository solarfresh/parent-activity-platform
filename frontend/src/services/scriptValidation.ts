import { choiceSegmentValidator } from "@/composables/cartoon/useChoiceSegment";
import { seekSegmentValidator } from "@/composables/cartoon/useSeekSegment";
import type { ScriptSegment } from "@/interfaces/flow";
import type {
  SegmentValidator,
  ValidateScript,
} from "@/interfaces/playerModules";
import { imageRefById, layerPictureRef } from "@/services/catalogMedia";

/** Script load validation (US-114): the validation
 *  module's one pure function. The function has no state
 *  and no side effects — the script, the located index and
 *  the catalog lookups come in as parameters, the first
 *  error (or null) comes out; the integration layer calls
 *  it on load and on script change and owns the error
 *  screen.
 *
 *  The module itself runs only the global checks (scene
 *  backgrounds and layer references below); everything
 *  specific to one segment type lives in that segment's
 *  own module as its SegmentValidator and is reached
 *  through the static dispatch table — the registration
 *  moves in with the hosts in US-117, and a missing row is
 *  guarded by US-120's registration-completeness test.
 *  Error strings are the load screen's wording and are
 *  pinned by this module's tests. */

const segmentValidators: Partial<
  Record<ScriptSegment["type"], SegmentValidator>
> = {
  choice: choiceSegmentValidator,
  seek: seekSegmentValidator,
};

/** Dispatch order: the table's rows run in this order
 *  after the global checks, and the first error wins. */
const dispatchOrder: ScriptSegment["type"][] = ["choice", "seek"];

export const validateScript: ValidateScript = (script, located, lookups) => {
  const carried = (ref: { key: string; name: string }) =>
    lookups.hasMedia(ref.key, ref.name);
  for (const scene of script.scenes) {
    if (!carried(imageRefById(scene.backgroundId))) {
      return `未登記的圖層背景：${scene.backgroundId}`;
    }
    for (const layer of scene.layers ?? []) {
      if (!carried(layerPictureRef(layer))) {
        return layer.kind === "character"
          ? `未登記的角色姿勢：${layer.id}／${layer.pose ?? ""}`
          : `未登記的圖層圖片：${layer.id}`;
      }
    }
  }
  for (const type of dispatchOrder) {
    const validator = segmentValidators[type];
    if (!validator) continue;
    const error = validator(located, lookups);
    if (error) return error;
  }
  return null;
};
