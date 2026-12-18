import type { ScriptData } from "@/interfaces/flow";

/**
 * Episode API (US-024 B2): fetches an episode script from the
 * backend DB through the same-origin `/api` proxy (Vite dev proxy
 * and production nginx both forward it). Published episodes are
 * public reading material, so no API key rides in the browser;
 * the family key stays for Muse access and future writes.
 *
 * The response body is the script document itself in the player's
 * ScriptData shape. If the API payload ever differs from
 * ScriptData, conversion belongs in this layer, not in the player
 * (script-generation conversion is Backlog US-019). A failed or
 * unknown episode rejects explicitly so App.vue can show its
 * load-error and retry state.
 *
 * The required top-level shape (id/title/start strings, words
 * object, scenes array) is checked here so a contract break
 * rejects naming the field instead of reaching the player as a
 * cast; deep script validation stays with the pre-mount
 * validateScript in App.vue (T01). Script document field naming
 * itself is T04c.
 */
export async function getEpisodeScript(id: string): Promise<ScriptData> {
  let response: Response;
  try {
    response = await fetch(`/api/v1/episodes/${encodeURIComponent(id)}`);
  } catch {
    throw new Error("無法連上劇本服務");
  }
  if (!response.ok) {
    throw new Error(`劇本服務回應 ${response.status}`);
  }
  const payload: unknown = await response.json();
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new Error("劇本服務回應格式不正確：不是物件");
  }
  const record = payload as Record<string, unknown>;
  for (const field of ["id", "title", "start"]) {
    if (typeof record[field] !== "string") {
      throw new Error(`劇本服務回應格式不正確：缺少必填欄位 ${field}`);
    }
  }
  if (
    typeof record.words !== "object" ||
    record.words === null ||
    Array.isArray(record.words)
  ) {
    throw new Error("劇本服務回應格式不正確：缺少必填欄位 words");
  }
  if (!Array.isArray(record.scenes)) {
    throw new Error("劇本服務回應格式不正確：缺少必填欄位 scenes");
  }
  return payload as ScriptData;
}
