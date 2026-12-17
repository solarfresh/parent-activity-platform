import type { InjectionKey, Ref } from "vue";

/**
 * Scene domain contract (tracker task T22).
 *
 * CartoonStage is the stage skeleton in the scene domain (decided
 * 2026-12-15: no separate template layer). It owns layering, dimmed
 * focus, scene transitions, and the flight layer; KitchenScene is a
 * background only. State is given from outside — the flow decides
 * focus, scene, and flights; components only present and report.
 *
 * Flight positions use an anchor registry (decided 2026-12-15):
 * CartoonStage provides a registry, components register an anchor id
 * with a position getter on mount and unregister on unmount, and a
 * flight resolves actual positions at flight time. The stage never
 * measures a prop component's DOM and props know nothing about
 * flights; both sides only share the anchor id. The assembling page
 * assigns anchor ids (who is "tray", who is "bowl"); script data
 * only references ids. An unregistered anchor falls back to the
 * stage's predefined zone position.
 *
 * A flight reports "flight-done" only after it finishes performing;
 * the flow updates material state on that report, not on tap, so the
 * picture and the state stay in step. While a flight is performing,
 * the stage does not accept a new flight request.
 */

/** Stage focus: normal, or dimmed so practice elements stand out. */
export type StageFocus = "normal" | "dimmed";

/** Position as fractions of the stage box (0..1 on both axes). */
export interface AnchorPosition {
  x: number;
  y: number;
}

/**
 * Position getter registered by a component. It receives the stage's
 * bounding rect and returns the anchor's current position as stage
 * fractions (typically from its own element rect), or null when the
 * anchor is not currently measurable.
 */
export type AnchorPositionGetter = (
  stageRect: DOMRect,
) => AnchorPosition | null;

/** Registry CartoonStage provides to descendant components. */
export interface StageAnchorRegistry {
  register: (id: string, getPosition: AnchorPositionGetter) => void;
  unregister: (id: string) => void;
  /** Resolve an anchor id to a position, or null when unregistered
   *  or not measurable; the stage then uses its fallback zone. */
  resolve: (id: string) => AnchorPosition | null;
}

export const stageAnchorKey: InjectionKey<StageAnchorRegistry> =
  Symbol("stage-anchor-registry");

/** One flight request from the flow: fly this picture from one
 *  anchor to another. */
export interface FlightRequest {
  /** Optional caller id, echoed back with "flight-done". */
  id?: string;
  /** Picture shown flying, e.g. an emoji or symbol. */
  picture: string;
  /** Anchor id the flight starts from, e.g. "tray". */
  from: string;
  /** Anchor id the flight ends at, e.g. "bowl". */
  to: string;
}

export type StageMode = "warm" | "cool" | "magic" | "garden";

export interface KitchenSceneProps {
  /** Saturated stage palette selected by the scene's stage-mode
   *  vocabulary id; unknown modes fall back to the warm kitchen. */
  mode?: StageMode;
}

/** KitchenScene is presentation only and emits nothing. */
export type KitchenSceneEmits = Record<never, never>;

export interface GardenSceneProps {
  /** Stage palette mood; the garden decor itself comes from the
   *  scene's backgroundId vocabulary (issue #56), so an unknown or
   *  non-garden mode only tints the garden, never replaces it. */
  mode?: StageMode;
}

/** GardenScene is presentation only and emits nothing. */
export type GardenSceneEmits = Record<never, never>;

export interface ParkSceneProps { mode?: StageMode; }
export type ParkSceneEmits = Record<never, never>;

export interface CartoonStageProps {
  focus?: StageFocus;
  /** Changing this key cross-fades to the next scene; the same key
   *  does not replay the transition. */
  sceneKey?: string;
  /** Current flight request, or null. Set back to null after
   *  "flight-done" before requesting the next flight. Requests
   *  arriving while a flight is performing are not accepted. */
  flight?: FlightRequest | null;
  /** Fallback zone positions by anchor id, used when an anchor is
   *  not registered. Merged over the stage defaults. */
  zones?: Record<string, AnchorPosition>;
}

export interface CartoonStageEmits {
  /** The flight finished performing; the flow may now update the
   *  material state the flight was carrying. */
  "flight-done": [request: FlightRequest];
}

/** Options for useAnchorRegistry, the anchor registry logic split
 *  out of CartoonStage (2026-12-15). The composable provides the
 *  registry under stageAnchorKey; the contract above is unchanged. */
export interface UseAnchorRegistryOptions {
  /** Stage element anchors resolve positions against. */
  stageEl: Ref<HTMLElement | null>;
  /** Fallback zone positions by anchor id, merged over the
   *  defaults. A getter so prop changes are picked up. */
  zones?: () => Record<string, AnchorPosition>;
}

export interface UseAnchorRegistryReturn {
  /** The registry provided to descendant components. */
  registry: StageAnchorRegistry;
  /** Resolve an anchor id to a position, falling back to the
   *  predefined zone when unregistered or unmeasurable. */
  positionFor: (id: string) => AnchorPosition;
}

/** A flight currently performing, for the stage template to render. */
export interface ActiveFlight {
  request: FlightRequest;
  from: AnchorPosition;
  to: AnchorPosition;
  /** Flips true one frame after mount so the CSS transition runs. */
  started: boolean;
}

/** Options for useFlight, the flight logic split out of
 *  CartoonStage (2026-12-15). */
export interface UseFlightOptions {
  /** Current flight request getter, watched for new requests. */
  flight: () => FlightRequest | null | undefined;
  /** Resolve an anchor id to a position (from useAnchorRegistry). */
  positionFor: (id: string) => AnchorPosition;
  /** Flight duration in ms, read at flight time (stage token). */
  duration: () => number;
  /** Called with the request only after the flight finishes. */
  onDone: (request: FlightRequest) => void;
}

export interface UseFlightReturn {
  /** Flight currently performing, or null when idle. Requests
   *  arriving while this is set are not accepted. */
  activeFlight: Ref<ActiveFlight | null>;
}
