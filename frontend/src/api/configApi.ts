import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";

/** Runtime config (issue #189 T02): public values the frontend
 *  needs at runtime, served by the backend so the frontend
 *  carries no vars of its own. Sections group settings by area;
 *  an unconfigured value is null, never a guessed default. */

export interface RuntimeConfig {
  auth: {
    googleClientId: string | null;
  };
}

export async function fetchRuntimeConfig(): Promise<RuntimeConfig> {
  const response = await apiClient.get(endpoints.config);
  return response.data as RuntimeConfig;
}
