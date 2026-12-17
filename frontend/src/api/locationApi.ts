import type { EpisodeSummary, LocationSummary } from "@/interfaces/map";

/**
 * Location API (B3): the town map reads places and each place's
 * published episodes from the backend DB through the same-origin
 * `/api` proxy. Places and published episodes are public reading
 * material, so no API key rides in the browser. A failed request
 * rejects explicitly so the page can show its load-error and retry
 * state instead of an empty town.
 *
 * List endpoints return the backend list envelope
 * `{version, count, results}`; the results array is unwrapped here
 * so callers only see summaries. A payload without a results array
 * is a contract break and rejects instead of rendering as empty.
 */
async function getList<T>(path: string, serviceName: string): Promise<T[]> {
  let response: Response;
  try {
    response = await fetch(path);
  } catch {
    throw new Error(`無法連上${serviceName}服務`);
  }
  if (!response.ok) {
    throw new Error(`${serviceName}服務回應 ${response.status}`);
  }
  const payload = (await response.json()) as { results?: unknown };
  if (!Array.isArray(payload.results)) {
    throw new Error(`${serviceName}服務回應格式不正確`);
  }
  return payload.results as T[];
}

export function getLocations(): Promise<LocationSummary[]> {
  return getList<LocationSummary>("/api/v1/locations", "地圖");
}

/** Published episodes at one place (F2 episode picking). Fetched
 *  separately from the location list (B3 option B) so the map load
 *  does not grow with every episode. */
export function getLocationEpisodes(
  locationId: string,
): Promise<EpisodeSummary[]> {
  return getList<EpisodeSummary>(
    `/api/v1/locations/${encodeURIComponent(locationId)}/episodes`,
    "選集",
  );
}
