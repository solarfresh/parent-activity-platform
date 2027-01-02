import { choiceLoadError } from "@/composables/cartoon/useChoiceSegment";
import { choiceOptionPictureId } from "@/interfaces/flow";
import type { ValidateScript } from "@/interfaces/playerModules";
import { imageRefById, layerPictureRef } from "@/services/catalogMedia";

/** Script load validation (US-114 T01): the layered
 *  player's global checks as the validation module's one
 *  pure function, extracted unchanged from LayeredCartoon's
 *  layerError computed. The function has no state and no
 *  side effects — the script, the located index and the
 *  catalog lookups come in as parameters, the first error
 *  (or null) comes out; the integration layer calls it on
 *  load and on script change and owns the error screen.
 *
 *  The global checks walk the script's scenes directly;
 *  the located index serves the segment dispatch, which
 *  lands with the per-segment validators in US-114 T02 —
 *  until then the choice segment's own check is still
 *  called where it sits (choiceLoadError) and the seek
 *  module keeps its own error, exactly as before the move.
 *  Error strings are the load screen's wording and are
 *  pinned by this module's tests; they do not change here. */
export const validateScript: ValidateScript = (script, located, lookups) => {
  // `located` is unused until the segment dispatch lands
  // (US-114 T02); the global checks walk the script itself.
  void located;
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
    for (const segment of scene.segments) {
      if (segment.type === "choice") {
        for (const option of segment.options) {
          // US-105: the kind shape is data, checked on the raw
          // document — an option that mixes the two kinds'
          // fields up, or drops its display text, is a script
          // error and fails the load loudly. The checks read
          // the option as raw fields: the static types claim
          // the shape already holds, the load has to verify it.
          const raw = option as {
            kind?: string;
            text?: unknown;
            itemId?: string;
            pictureId?: string;
          };
          const optionLabel = `選項 ${segment.id}／${option.id}`;
          if (raw.kind !== "item" && raw.kind !== "text") {
            return `${optionLabel} 未宣告 kind（item／text）`;
          }
          if (typeof raw.text !== "string" || !raw.text) {
            return `${optionLabel} 缺顯示文字（text）`;
          }
          if (raw.kind === "item") {
            if (!raw.itemId) {
              return `${optionLabel} 是 item 選項但缺 itemId`;
            }
            if (raw.pictureId !== undefined) {
              return `${optionLabel} 是 item 選項但帶了 pictureId`;
            }
          } else if (raw.itemId !== undefined) {
            return `${optionLabel} 是 text 選項但帶了 itemId`;
          }
          const pictureId = choiceOptionPictureId(option);
          if (pictureId) {
            if (!carried(imageRefById(pictureId))) {
              return `未登記的選項圖片：${pictureId}`;
            }
            if (
              !(scene.layers ?? []).some(
                (layer) => layer.id === pictureId,
              )
            ) {
              return `選項圖片不在場景圖層中：${pictureId}`;
            }
          }
        }
        const loadError = choiceLoadError(segment);
        if (loadError) return loadError;
      }
    }
    // A seek segment resolves its target from a record; the
    // choice that wrote the record must be all-item, because
    // backtracking collects its options' items as the seek's
    // possible set (US-105, the frontend half of the backend
    // write-path rule).
    for (const segment of scene.segments) {
      if (segment.type !== "seek" || !segment.fromRecord) continue;
      for (const otherScene of script.scenes) {
        for (const candidate of otherScene.segments) {
          if (
            candidate.type === "choice" &&
            candidate.recordAs === segment.fromRecord &&
            candidate.options.some((o) => o.kind !== "item")
          ) {
            return `seek 段落 ${segment.id} 的來源選項須全為 item：${candidate.id}`;
          }
        }
      }
    }
  }
  return null;
};
