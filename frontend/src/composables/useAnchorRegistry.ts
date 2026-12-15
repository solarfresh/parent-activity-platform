import { provide } from "vue";

import {
  stageAnchorKey,
  type AnchorPosition,
  type AnchorPositionGetter,
  type UseAnchorRegistryOptions,
  type UseAnchorRegistryReturn,
} from "@/interfaces/scene";

/** Fallback zone positions (stage fractions) for unregistered anchors. */
const defaultZones: Record<string, AnchorPosition> = {
  tray: { x: 0.2, y: 0.78 },
  bowl: { x: 0.5, y: 0.62 },
  plate: { x: 0.5, y: 0.72 },
  character: { x: 0.78, y: 0.55 },
};

/**
 * Anchor registry logic for the stage (T22 split, 2026-12-15).
 * Provides the registry descendant components register into:
 * each anchor id maps to a position getter, resolved against the
 * stage rect at flight time. Unregistered or unmeasurable anchors
 * fall back to predefined zone positions (caller zones merged over
 * the defaults). The stage never measures a prop component's DOM;
 * both sides only share the anchor id.
 */
export function useAnchorRegistry({
  stageEl,
  zones,
}: UseAnchorRegistryOptions): UseAnchorRegistryReturn {
  const anchors = new Map<string, AnchorPositionGetter>();

  const registry = {
    register: (id: string, getPosition: AnchorPositionGetter) =>
      anchors.set(id, getPosition),
    unregister: (id: string) => anchors.delete(id),
    resolve: (id: string): AnchorPosition | null => {
      const getter = anchors.get(id);
      if (!getter || !stageEl.value) return null;
      return getter(stageEl.value.getBoundingClientRect());
    },
  };

  provide(stageAnchorKey, registry);

  const zoneFor = (id: string): AnchorPosition =>
    zones?.()[id] ?? defaultZones[id] ?? { x: 0.5, y: 0.5 };

  const positionFor = (id: string): AnchorPosition =>
    registry.resolve(id) ?? zoneFor(id);

  return { registry, positionFor };
}
