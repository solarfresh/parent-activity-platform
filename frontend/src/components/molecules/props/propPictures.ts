import type { Component } from "vue";

import { propKeys as propIds } from "@/constants/vocabularyKeys";
import { vocabularyKeyOrSelf } from "@/state/vocabularyCatalog";
import BarleyTeaPicture from "./pictures/BarleyTeaPicture.vue";
import BlackTeaPicture from "./pictures/BlackTeaPicture.vue";
import CaramelSaucePicture from "./pictures/CaramelSaucePicture.vue";
import DomePicture from "./pictures/DomePicture.vue";
import EggTartPicture from "./pictures/EggTartPicture.vue";
import JuicePicture from "./pictures/JuicePicture.vue";
import MilkCustardPicture from "./pictures/MilkCustardPicture.vue";
import MilkPicture from "./pictures/MilkPicture.vue";
import MixingBowlPicture from "./pictures/MixingBowlPicture.vue";
import OutfitApronPicture from "./pictures/OutfitApronPicture.vue";
import OutfitDressPicture from "./pictures/OutfitDressPicture.vue";
import OutfitOverallsPicture from "./pictures/OutfitOverallsPicture.vue";
import PlatePicture from "./pictures/PlatePicture.vue";
import PlatedSnackPicture from "./pictures/PlatedSnackPicture.vue";
import RabbitPicture from "./pictures/RabbitPicture.vue";
import SnackPicture from "./pictures/SnackPicture.vue";
import OvenPicture from "./pictures/OvenPicture.vue";
import RefrigeratorPicture from "./pictures/RefrigeratorPicture.vue";
import StrawberrySaucePicture from "./pictures/StrawberrySaucePicture.vue";
import BallPicture from "./pictures/BallPicture.vue";
import GrabBallPicture from "./pictures/GrabBallPicture.vue";
import WaveHandPicture from "./pictures/WaveHandPicture.vue";
import ShoutPicture from "./pictures/ShoutPicture.vue";
import AskPicture from "./pictures/AskPicture.vue";
import WalkAwayPicture from "./pictures/WalkAwayPicture.vue";
import IgnorePicture from "./pictures/IgnorePicture.vue";
import GreetMovePicture from "./pictures/GreetMovePicture.vue";
import HideBallPicture from "./pictures/HideBallPicture.vue";
import KeepThrowPicture from "./pictures/KeepThrowPicture.vue";
import ShoutWakePicture from "./pictures/ShoutWakePicture.vue";
import SitTogetherPicture from "./pictures/SitTogetherPicture.vue";
import OutfitHeartPicture from "./pictures/OutfitHeartPicture.vue";
import OutfitStarPicture from "./pictures/OutfitStarPicture.vue";

/**
 * Prop picture registry: the platform's illustration vocabulary as
 * data. Script data references a picture by its UUID id by vocabulary key (vocabularyKeys); this object
 * maps each id to its information (label, viewBox) and to the
 * component that draws it. Drawings stay component templates — no
 * SVG strings, no v-html — so parameters and animation can be
 * added to a drawing later without changing the registry shape.
 * Since R4b a drawing may take parameters (the finished snack's
 * kind and sauce, D06); PropPicture forwards them as props.
 *
 * The id list is enumerable (`propPictureIds`) for load-time id
 * validation (R2b) and for matching the DB vocabulary table later:
 * the same ids key both. Adding a picture means adding one drawing
 * component and one entry here; script data shape does not change.
 */
export interface PropPictureEntry {
  /** Name for the co-viewing parent, e.g. shown in aria-label. */
  label: string;
  /** SVG viewBox the drawing is authored in. */
  viewBox: string;
  /** Component rendering the drawing inside PropPicture's <svg>. */
  component: Component;
}

export const propPictures = {
  [propIds.eggTart]: { label: "蛋塔", viewBox: "0 0 200 160", component: EggTartPicture },
  [propIds.milkCustard]: {
    label: "奶酪",
    viewBox: "0 0 200 160",
    component: MilkCustardPicture,
  },
  [propIds.oven]: { label: "烤箱", viewBox: "0 0 200 160", component: OvenPicture },
  [propIds.refrigerator]: {
    label: "冰箱",
    viewBox: "0 0 200 160",
    component: RefrigeratorPicture,
  },
  [propIds.strawberrySauce]: {
    label: "草莓醬",
    viewBox: "0 0 200 160",
    component: StrawberrySaucePicture,
  },
  [propIds.caramelSauce]: {
    label: "焦糖醬",
    viewBox: "0 0 200 160",
    component: CaramelSaucePicture,
  },
  [propIds.milk]: { label: "牛奶", viewBox: "0 0 200 160", component: MilkPicture },
  [propIds.juice]: { label: "果汁", viewBox: "0 0 200 160", component: JuicePicture },
  // R4b: dedicated pictures replacing the borrowed option pictures,
  // plus centre props and the practice word picture. `snack` and
  // `plated-snack` take kind/sauce parameters (D06).
  [propIds.outfitApron]: {
    label: "圍裙",
    viewBox: "0 0 200 160",
    component: OutfitApronPicture,
  },
  [propIds.outfitDress]: {
    label: "粉紅洋裝",
    viewBox: "0 0 200 160",
    component: OutfitDressPicture,
  },
  [propIds.outfitOveralls]: {
    label: "吊帶褲",
    viewBox: "0 0 200 160",
    component: OutfitOverallsPicture,
  },
  [propIds.barleyTea]: {
    label: "麥茶",
    viewBox: "0 0 200 160",
    component: BarleyTeaPicture,
  },
  [propIds.blackTea]: {
    label: "紅茶",
    viewBox: "0 0 200 160",
    component: BlackTeaPicture,
  },
  [propIds.mixingBowl]: {
    label: "攪拌碗",
    viewBox: "0 0 200 160",
    component: MixingBowlPicture,
  },
  [propIds.dome]: { label: "蓋子", viewBox: "0 0 200 160", component: DomePicture },
  [propIds.plate]: { label: "盤子", viewBox: "0 0 200 160", component: PlatePicture },
  [propIds.rabbit]: { label: "兔子", viewBox: "0 0 200 160", component: RabbitPicture },
  [propIds.snack]: { label: "點心", viewBox: "0 0 200 160", component: SnackPicture },
  [propIds.platedSnack]: {
    label: "擺好的點心",
    viewBox: "0 0 200 160",
    component: PlatedSnackPicture,
  },
  [propIds.ball]: { label: "球", viewBox: "0 0 200 160", component: BallPicture },
  [propIds.grabBall]: { label: "跑進去搶球", viewBox: "0 0 200 160", component: GrabBallPicture },
  [propIds.waveHand]: { label: "揮手等待", viewBox: "0 0 200 160", component: WaveHandPicture },
  [propIds.shout]: { label: "大聲叫停", viewBox: "0 0 200 160", component: ShoutPicture },
  [propIds.ask]: { label: "開口問", viewBox: "0 0 200 160", component: AskPicture },
  [propIds.walkAway]: { label: "轉身走開", viewBox: "0 0 200 160", component: WalkAwayPicture },
  [propIds.ignore]: { label: "不理她", viewBox: "0 0 200 160", component: IgnorePicture },
  [propIds.greetMove]: { label: "打招呼挪位置", viewBox: "0 0 200 160", component: GreetMovePicture },
  [propIds.hideBall]: { label: "把球藏起來", viewBox: "0 0 200 160", component: HideBallPicture },
  [propIds.keepThrow]: { label: "繼續丟球", viewBox: "0 0 200 160", component: KeepThrowPicture },
  [propIds.shoutWake]: { label: "大聲叫她起來", viewBox: "0 0 200 160", component: ShoutWakePicture },
  [propIds.sitTogether]: { label: "陪她坐下", viewBox: "0 0 200 160", component: SitTogetherPicture },
  [propIds.outfitHeart]: { label: "紅色愛心衣", viewBox: "0 0 200 160", component: OutfitHeartPicture },
  [propIds.outfitStar]: { label: "藍色星星衣", viewBox: "0 0 200 160", component: OutfitStarPicture },
} as const satisfies Record<string, PropPictureEntry>;

/** A picture id that exists in the registry. Script data keeps
 *  pictureId as string (scripts come from data, later the DB, and
 *  an unknown id must render a placeholder, not fail to compile);
 *  consumers that want the narrowed type can use this. */
export type PropPictureId = keyof typeof propPictures;

/** Every registered picture id, for validation and DB matching. */
export const propPictureIds = Object.keys(propPictures) as PropPictureId[];

/** Registry lookup that accepts any script string id. */
export function getPropPicture(pictureId: string): PropPictureEntry | undefined {
  return (propPictures as Record<string, PropPictureEntry>)[
    vocabularyKeyOrSelf(pictureId)
  ];
}
