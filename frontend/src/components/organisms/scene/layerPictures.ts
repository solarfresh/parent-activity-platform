import courtyardTreeBackground from "@/assets/school/courtyard-tree-background.webp";
import buztoPointRight from "@/assets/character/buzto/point-right.webp";
import mimiHoldBox from "@/assets/character/mimi/hold-box.webp";
import mimiAskFront from "@/assets/character/mimi/ask-front.webp";
import mimiWave from "@/assets/character/mimi/wave.webp";
import anchorCup from "@/assets/zhuyin/anchor-cup.webp";
import blankCard from "@/assets/zhuyin/blank-card.webp";
import anchorDoor from "@/assets/zhuyin/anchor-door.webp";
import anchorSprout from "@/assets/zhuyin/anchor-sprout.webp";
import anchorCupPlain from "@/assets/zhuyin/anchor-cup-plain.webp";
import anchorDoorPlain from "@/assets/zhuyin/anchor-door-plain.webp";
import anchorSproutPlain from "@/assets/zhuyin/anchor-sprout-plain.webp";
import { backgroundKeys as backgroundIds, characterKeys as characterIds, zhuyinCardKeys as zhuyinCardIds } from "@/constants/vocabularyKeys";

/**
 * Layer-stage registries (US-069, brief option B): raster layer
 * pictures for scripts whose scenes declare `layers`. Backgrounds,
 * character poses and pictures are keyed by vocabulary id, like
 * sceneBackgrounds and propPictures; an id with no entry is a
 * script error the layered player reports, never a fallback image.
 */
export const layerBackgrounds: Record<string, { label: string; src: string }> = {
  [backgroundIds.courtyardTree]: {
    label: "校園中庭大樹下",
    src: courtyardTreeBackground,
  },
};

/** Poses per character id: pose name (script `pose`) to image. */
export const characterPosePictures: Record<
  string,
  Record<string, { label: string; src: string }>
> = {
  [characterIds.rabbit]: {
    "point-right": { label: "巴茲兔指右", src: buztoPointRight },
  },
  [characterIds.cat]: {
    "hold-box": { label: "咪咪抱卡盒", src: mimiHoldBox },
    "ask-front": { label: "咪咪正面提問", src: mimiAskFront },
    wave: { label: "咪咪揮手", src: mimiWave },
  },
};

export const layerPictures: Record<string, { label: string; src: string }> = {
  [zhuyinCardIds.blank]: { label: "空白小卡", src: blankCard },
  [zhuyinCardIds.cup]: { label: "注音卡 ㄅ 杯子", src: anchorCup },
  [zhuyinCardIds.door]: { label: "注音卡 ㄇ 門", src: anchorDoor },
  [zhuyinCardIds.sprout]: { label: "注音卡 ㄚ 芽", src: anchorSprout },
  // Corner-free variants of the same cards for S3 (US-069): the
  // glyph card is the only symbol reference there, so the image
  // card hides its corner index. Keys match the plainCardKey in
  // each symbol's seek data (constants/zhuyinSymbols.ts); they are
  // artwork variants of the same vocabulary items, not separate
  // vocabulary, so they stay frontend-registry only.
  "prop-zhuyin-card-cup-plain": { label: "注音卡 ㄅ 杯子（無角標）", src: anchorCupPlain },
  "prop-zhuyin-card-door-plain": { label: "注音卡 ㄇ 門（無角標）", src: anchorDoorPlain },
  "prop-zhuyin-card-sprout-plain": { label: "注音卡 ㄚ 芽（無角標）", src: anchorSproutPlain },
};
