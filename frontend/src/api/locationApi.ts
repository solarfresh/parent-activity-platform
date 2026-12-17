import type { LocationSummary } from "@/interfaces/map";

/**
 * Location API (B3): the town map reads places from the backend DB
 * through the same-origin `/api` proxy. Places are public reading
 * material like published episodes, so no API key rides in the
 * browser. A failed request rejects explicitly so the map page can
 * show its load-error and retry state instead of an empty town.
 */
export async function getLocations(): Promise<LocationSummary[]> {
  let response: Response;
  try {
    response = await fetch("/api/v1/locations");
  } catch {
    throw new Error("無法連上地圖服務");
  }
  if (!response.ok) {
    throw new Error(`地圖服務回應 ${response.status}`);
  }
  return (await response.json()) as LocationSummary[];
}
