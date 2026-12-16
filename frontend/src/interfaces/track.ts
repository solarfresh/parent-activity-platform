import type { ComputedRef, Ref } from "vue";

/**
 * Shared contract for the track domain (tracker task T18).
 *
 * The track molecules (TrackStop / TrackPath / TrackGuide) and the
 * useTrackProgress composable implement this contract; SlideTrack
 * assembly and the script flow consume it from here instead of
 * digging types out of components or the composable.
 */

/** Path geometry of the track. */
export type TrackShape = "straight" | "arc";

/** Visual skin of the track path; changing skin keeps the skeleton. */
export type TrackSkin = "plain" | "railway";

/** A stop's state relative to the guide's current position. */
export type TrackStopState = "passed" | "current" | "upcoming";

export interface TrackStopProps {
  state?: TrackStopState;
  /** Symbol shown on the stop card, e.g. "ㄚˇ"; tone marks render
   *  superscript via ZhuyinText (Q04). Slot content overrides. */
  label?: string;
  /** Horizontal position along the track, in percent. */
  x?: number;
  /** Vertical position, in percent. */
  y?: number;
}

export interface TrackPathProps {
  shape?: TrackShape;
  skin?: TrackSkin;
}

export interface TrackGuideProps {
  /** Position along the track, 0 to 1. */
  progress?: number;
  shape?: TrackShape;
}

export interface TrackGuideEmits {
  /** The guide reached the end of the track (progress reached 1). */
  arrived: [];
}

export interface UseTrackProgressOptions {
  stopCount: number;
  /** Milliseconds for one advance animation; align with speech. */
  duration?: number;
  /** Called with the stop index when an advance arrives. */
  onArrive?: (index: number) => void;
}

export interface UseTrackProgressReturn {
  /** Animated position along the track, 0 to 1. */
  progress: Ref<number>;
  currentIndex: Ref<number>;
  moving: Ref<boolean>;
  advanceTo: (index: number) => void;
  reset: () => void;
  cancel: () => void;
  stopState: ComputedRef<(index: number) => TrackStopState>;
  stopProgress: (index: number) => number;
}

/** SlideTrack presentation modes: demonstration, practice round, and
 *  ending challenge without demonstration. Mode affects presentation
 *  only; the sliding logic is shared. */
export type SlideTrackMode = "demo" | "practice" | "challenge";

export interface SlideTrackProps {
  /** Stop contents in order, e.g. ["ㄘ", "ㄠˇ"] for one blend. */
  stops: string[];
  mode?: SlideTrackMode;
  /** Station the flow wants the guide at. Changing it slides the
   *  guide there from its current position, forward or back one or
   *  more stations; no reset needed. Replaying the same station is
   *  done by stepping back first, matching the practice motion. */
  targetIndex?: number;
  shape?: TrackShape;
  skin?: TrackSkin;
  /** Milliseconds for one slide; defaults to the track token value
   *  the flow aligns with lengthened speech. */
  duration?: number;
}

export interface SlideTrackEmits {
  /** The guide arrived at a station. */
  arrived: [index: number];
  /** The guide arrived at the last station. */
  complete: [];
}
