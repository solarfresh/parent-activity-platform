import { QueryCache, QueryClient, useQuery } from "@tanstack/vue-query";
import type { Pinia } from "pinia";
import { computed, type Ref } from "vue";

import { CodedError } from "@/api/errors";
import { getSituationScript } from "@/api/situationApi";
import { getLocationSituations, getLocations } from "@/api/locationApi";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import {
  catalogBackgroundKeys,
  catalogPictureKeys,
} from "@/state/catalog";
import { validateScript } from "@/composables/useScriptFlow";
import { useToastStore } from "@/stores/toast";

/**
 * Server-state queries (T09): TanStack Query owns loading,
 * caching, and stale-response protection for the three reads —
 * locations, a place's situations, and a situation script —
 * replacing the hand-written load counters and the Pinia picker
 * id map (T02a/T02b/T08), whose per-location slots are exactly
 * the query cache keyed by location id.
 *
 * Cache is on (staleTime in main.ts): returning to the map or a
 * place shows the cached list immediately without refetching
 * while it is fresh; material lists change rarely, so a slightly
 * old list is acceptable. Retry is off so a load failure shows
 * the error screen immediately, as before.
 */
/**
 * App QueryClient (toast T03): a failed query — first load or
 * background refetch of cached data alike — pushes its coded
 * error to the toast store, which looks the parent message up
 * in the registry and dedups repeats of the same code while
 * open. Page error states and retry stay as they are; the
 * toast is the notice a parent sees even when cached content
 * is still on screen. Non-coded errors are programming errors,
 * not parent-facing failures, so they are not toasted.
 */
export function createAppQueryClient(pinia: Pinia): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error instanceof CodedError) {
          useToastStore(pinia).pushError(error.code);
        }
      },
    }),
    defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: false } },
  });
}

export function useLocationsQuery() {
  return useQuery({ queryKey: ["locations"], queryFn: getLocations });
}

export function useLocationSituationsQuery(locationId: Ref<string>) {
  return useQuery({
    queryKey: computed(() => ["location-situations", locationId.value]),
    queryFn: () => getLocationSituations(locationId.value),
  });
}

/** Script query: validation runs inside queryFn so an invalid
 *  script is a query error on the load-error screen and the
 *  player never mounts it (optimization T01 boundary). */
export function useSituationScriptQuery(situationId: Ref<string>) {
  return useQuery({
    queryKey: computed(() => ["situation-script", situationId.value]),
    queryFn: async () => {
      const loaded = await getSituationScript(situationId.value);
      try {
        // Known pictures span both players: component props and
        // the layered player's catalog pictures (US-069 choice
        // options point at layered anchor cards, which the prop
        // registry does not hold; since US-079 the layered lists
        // come from the catalog data instead of a registry).
        validateScript(
          loaded,
          [...propPictureIds, ...catalogPictureKeys()],
          [...sceneBackgroundIds, ...catalogBackgroundKeys()],
        );
      } catch (error) {
        // Registry message for parents; the problem list stays in
        // detail/console for whoever fixes the script.
        throw new CodedError(
          "script.invalid",
          error instanceof Error ? error.message : String(error),
        );
      }
      return loaded;
    },
  });
}
