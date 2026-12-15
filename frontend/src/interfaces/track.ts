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
