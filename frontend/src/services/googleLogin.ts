import { googleLogin, type AuthUser } from "@/api/authApi";
import { sessionStorageKeys } from "@/constants/storageKeys";
import { useConfigStore } from "@/stores/config";

/** Google login service (US-052 T06): authorization-code
 *  redirect flow. State guards forged callbacks; backend
 *  exchanges the code with the client secret. */

export function googleRedirectUri(): string {
  return `${window.location.origin}/login`;
}

export function startGoogleLogin(): boolean {
  // Runtime config, loaded by App.vue before pages render
  // (issue #189 T02); null means the maintainer has not
  // configured Google login.
  const clientId = useConfigStore().config?.auth.googleClientId;
  if (!clientId) return false;
  const stateKey = sessionStorageKeys.googleLoginState;
  const state = crypto.randomUUID();
  sessionStorage.setItem(stateKey, state);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
  });
  window.location.href =
    `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  return true;
}

export async function finishGoogleLogin(
  code: string,
  state: unknown,
): Promise<AuthUser> {
  const stateKey = sessionStorageKeys.googleLoginState;
  const expected = sessionStorage.getItem(stateKey);
  sessionStorage.removeItem(stateKey);
  if (!expected || state !== expected) {
    throw new Error("state-mismatch");
  }
  return googleLogin(code, googleRedirectUri());
}
