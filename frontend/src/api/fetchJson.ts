import { CodedError } from "@/api/errors";

/**
 * Shared JSON fetch (toast T01): the one place network, non-ok,
 * and non-JSON failures become coded errors, replacing the copies
 * in episodeApi and locationApi. A non-JSON body (proxy error
 * page, truncated response) rejects as api.invalid-json instead
 * of leaking the English SyntaxError to parents.
 */
export async function fetchJson(path: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path);
  } catch {
    throw new CodedError("api.network", `fetch failed: ${path}`);
  }
  if (!response.ok) {
    throw new CodedError(
      "api.http",
      `${path} responded ${response.status}`,
    );
  }
  try {
    return await response.json();
  } catch {
    throw new CodedError("api.invalid-json", `${path} returned non-JSON`);
  }
}
