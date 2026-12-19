import type { LocationSummary } from "@/interfaces/map";

/**
 * Which face the town map page shows (US-042).
 *
 * Empty means the locations list came back with no places at all
 * (tracker D04): a place without situations is an
 * under-construction marker concern, so a list holding only
 * under-construction places is non-empty and still shows the map.
 * Existing locations win over a background refetch error — the map
 * stays up and the toast reports the failure — and an empty list
 * wins over the error too, so the parent row's retry is the one
 * recovery action instead of two competing error faces.
 */
export type TownMapViewState = "loading" | "error" | "empty" | "map";

export function townMapViewState(
  locations: LocationSummary[] | undefined,
  loadError: string | null,
): TownMapViewState {
  if (locations !== undefined) {
    return locations.length > 0 ? "map" : "empty";
  }
  return loadError ? "error" : "loading";
}
