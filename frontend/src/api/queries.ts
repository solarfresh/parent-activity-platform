import { useQuery } from "@tanstack/vue-query";
import { computed, type Ref } from "vue";

import { CodedError } from "@/api/errors";
import { getEpisodeScript } from "@/api/episodeApi";
import { getLocationEpisodes, getLocations } from "@/api/locationApi";
import { propPictureIds } from "@/components/molecules/props/propPictures";
import { sceneBackgroundIds } from "@/components/organisms/scene/sceneBackgrounds";
import { validateScript } from "@/composables/useScriptFlow";

/**
 * Server-state queries (T09): TanStack Query owns loading,
 * caching, and stale-response protection for the three reads —
 * locations, a place's episodes, and an episode script —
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
export function useLocationsQuery() {
  return useQuery({ queryKey: ["locations"], queryFn: getLocations });
}

export function useLocationEpisodesQuery(locationId: Ref<string>) {
  return useQuery({
    queryKey: computed(() => ["location-episodes", locationId.value]),
    queryFn: () => getLocationEpisodes(locationId.value),
  });
}

/** Script query: validation runs inside queryFn so an invalid
 *  script is a query error on the load-error screen and the
 *  player never mounts it (optimization T01 boundary). */
export function useEpisodeScriptQuery(episodeId: Ref<string>) {
  return useQuery({
    queryKey: computed(() => ["episode-script", episodeId.value]),
    queryFn: async () => {
      const loaded = await getEpisodeScript(episodeId.value);
      try {
        validateScript(loaded, propPictureIds, sceneBackgroundIds);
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
