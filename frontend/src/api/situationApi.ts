import { endpoints } from "@/api/endpoints";
import { CodedError } from "@/api/errors";
import { fetchJson } from "@/api/fetchJson";
import type { ScriptData } from "@/interfaces/flow";

/**
 * LearningSituation API (US-024 B2): fetches a situation script from the
 * backend DB through the same-origin `/api` proxy (Vite dev proxy
 * and production nginx both forward it). Published situations are
 * public reading material, so no API key rides in the browser;
 * the family key stays for Muse access and future writes.
 *
 * The response body is the script document itself in the player's
 * ScriptData shape. If the API payload ever differs from
 * ScriptData, conversion belongs in this layer, not in the player
 * (script-generation conversion is Backlog US-019). A failed or
 * unknown situation rejects explicitly so App.vue can show its
 * load-error and retry state.
 *
 * The required top-level shape (id/title/start strings, words
 * object, scenes array) is checked here so a contract break
 * rejects naming the field instead of reaching the player as a
 * cast; deep script validation stays with the pre-mount
 * validateScript in App.vue (T01). Script document field naming
 * itself is T04c.
 */
export async function getSituationScript(id: string): Promise<ScriptData> {
  const payload = await fetchJson(
    endpoints.situation(id),
  );
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new CodedError("api.invalid-shape", "situation payload is not an object");
  }
  const record = payload as Record<string, unknown>;
  for (const field of ["id", "title", "start"]) {
    if (typeof record[field] !== "string") {
      throw new CodedError(
        "api.invalid-shape",
        `situation payload missing required field ${field}`,
      );
    }
  }
  if (
    typeof record.words !== "object" ||
    record.words === null ||
    Array.isArray(record.words)
  ) {
    throw new CodedError(
      "api.invalid-shape",
      "situation payload missing required field words",
    );
  }
  if (!Array.isArray(record.scenes)) {
    throw new CodedError(
      "api.invalid-shape",
      "situation payload missing required field scenes",
    );
  }
  return payload as ScriptData;
}
