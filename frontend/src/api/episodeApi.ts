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
  return (await response.json()) as ScriptData;
}
