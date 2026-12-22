import { endpoints } from "@/api/endpoints";
import { CodedError } from "@/api/errors";
import { apiClient } from "@/api/client";
import type { LearningSituationSummary, LocationSummary } from "@/interfaces/map";

/**
 * Location API (B3): the town map reads places and each place's
 * published situations from the backend DB through the same-origin
 * `/api` proxy. Places and published situations are public reading
 * material, so no API key rides in the browser. A failed request
 * rejects explicitly so the page can show its load-error and retry
 * state instead of an empty town.
 *
 * List endpoints return the backend list envelope
 * `{version, count, results}`; the results array is unwrapped here
 * so callers only see summaries. A payload without a results array
 * is a contract break and rejects instead of rendering as empty.
 *
 * Since T04a the backend serializers emit camelCase keys for every
 * API (two naming conventions side by side were confusing), and
 * T04b syncs the frontend interfaces to that shape. Each summary
 * is checked for its required fields and their types here (option
 * A): a missing or mistyped field is a contract break and rejects
 * naming the field, instead of passing silently into components
 * that would render blanks. Extra fields are ignored so the
 * backend can add fields without breaking older frontends.
 */

type FieldKind = "string" | "number";

function checkSummary(
  value: unknown,
  fields: Record<string, FieldKind>,
  serviceName: string,
): void {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new CodedError(
      "api.invalid-shape",
      `${serviceName} summary item is not an object`,
    );
  }
  const record = value as Record<string, unknown>;
  for (const [field, kind] of Object.entries(fields)) {
    if (typeof record[field] !== kind) {
      throw new CodedError(
        "api.invalid-shape",
        `${serviceName} summary missing required field ${field}`,
      );
    }
  }
}

const LOCATION_FIELDS: Record<keyof LocationSummary, FieldKind> = {
  id: "string",
  name: "string",
  worldId: "string",
  sortOrder: "number",
  publishedSituationCount: "number",
};

// senderId and representativePropId are not shape-checked yet:
// both are nullable until US-076 adds publish-required validation
// for the invitation-card fields and backfills the older
// situations, so null is a legitimate value today and typeof
// cannot express "string or null". US-076 is where the check
// lands, once published situations always carry both ids.
const SITUATION_FIELDS: Record<
  Exclude<keyof LearningSituationSummary, "senderId" | "representativePropId">,
  FieldKind
> = {
  id: "string",
  name: "string",
  learningGoal: "string",
  title: "string",
  status: "string",
  locationId: "string",
  revision: "number",
  formatVersion: "string",
  invitationText: "string",
};

async function getList<T>(
  path: string,
  serviceName: string,
  fields: Record<string, FieldKind>,
): Promise<T[]> {
  const payload = (await apiClient.get(path)).data as { results?: unknown };
  if (!Array.isArray(payload?.results)) {
    throw new CodedError(
      "api.invalid-shape",
      `${serviceName} list payload has no results array`,
    );
  }
  for (const item of payload.results) {
    checkSummary(item, fields, serviceName);
  }
  return payload.results as T[];
}

export function getLocations(): Promise<LocationSummary[]> {
  return getList<LocationSummary>(endpoints.locations, "地圖", LOCATION_FIELDS);
}

/** Published situations at one place (F2 situation picking). Fetched
 *  separately from the location list (B3 option B) so the map load
 *  does not grow with every situation. */
export function getLocationSituations(
  locationId: string,
): Promise<LearningSituationSummary[]> {
  return getList<LearningSituationSummary>(
    endpoints.locationSituations(locationId),
    "情境列表",
    SITUATION_FIELDS,
  );
}
