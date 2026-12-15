import { onBeforeUnmount, ref, watch } from "vue";

import type {
  ActiveFlight,
  UseFlightOptions,
  UseFlightReturn,
} from "@/interfaces/scene";

/**
 * Flight logic for the stage (T22 split, 2026-12-15). Watches the
 * current flight request, resolves start/end positions through the
 * anchor registry, and reports completion only after the flight
 * finishes performing — the flow updates material state on that
 * report, not on tap. While a flight is performing, new requests
 * are not accepted. Presentation stays in the stage template,
 * which renders `activeFlight`.
 */
export function useFlight({
  flight,
  positionFor,
  duration,
  onDone,
}: UseFlightOptions): UseFlightReturn {
  const activeFlight = ref<ActiveFlight | null>(null);
  let flightTimer: ReturnType<typeof setTimeout> | undefined;
  let flightFrame: number | undefined;

  watch(flight, (request) => {
    if (!request || activeFlight.value) return;
    activeFlight.value = {
      request,
      from: positionFor(request.from),
      to: positionFor(request.to),
      started: false,
    };
    flightFrame = requestAnimationFrame(() => {
      if (activeFlight.value) activeFlight.value.started = true;
    });
    flightTimer = setTimeout(() => {
      const done = activeFlight.value?.request;
      activeFlight.value = null;
      if (done) onDone(done);
    }, duration());
  });

  onBeforeUnmount(() => {
    clearTimeout(flightTimer);
    if (flightFrame !== undefined) cancelAnimationFrame(flightFrame);
  });

  return { activeFlight };
}
