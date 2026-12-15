import type { ScriptData } from "@/interfaces/flow";
import { eggTartScript } from "@/scripts/eggTartScript";

/**
 * Mock episode API (T25): the future REST boundary for fetching an
 * episode script, mocked locally until scripts live in the backend
 * DB. The player only knows this interface — `getEpisodeScript(id)`
 * resolves the episode as player input (ScriptData) — so replacing
 * the mock with a real `GET /api/v1/episodes/{id}` call does not
 * touch the assembly page or App.vue. If the real API payload ever
 * differs from ScriptData, conversion belongs in this layer, not
 * in the player (script-generation conversion is Backlog US-019).
 *
 * The egg-tart episode is the only data today; an unknown id
 * rejects explicitly instead of resolving empty.
 */
const EPISODES: Record<string, ScriptData> = {
  [eggTartScript.id]: eggTartScript,
};

export function getEpisodeScript(id: string): Promise<ScriptData> {
  const script = EPISODES[id];
  if (!script) {
    return Promise.reject(new Error(`Unknown episode: ${id}`));
  }
  return Promise.resolve(script);
}
