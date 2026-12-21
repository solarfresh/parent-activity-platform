import type { AuthUser } from "@/api/authApi";
import {
  finishGoogleLogin,
  startGoogleLogin,
} from "@/services/googleLogin";

/** Unified third-party login interface: the login page only
 *  calls start/finish here; each provider implements the same
 *  shape (LINE US-053, Meta US-059 add entries, page unchanged). */

export type LoginProvider = "google" | "line" | "meta";

interface LoginService {
  start: () => boolean;
  finish: (code: string, state: unknown) => Promise<AuthUser>;
}

const services: Partial<Record<LoginProvider, LoginService>> = {
  google: { start: startGoogleLogin, finish: finishGoogleLogin },
};

export function startLogin(provider: LoginProvider): boolean {
  return services[provider]?.start() ?? false;
}

export async function finishLogin(
  provider: LoginProvider,
  code: string,
  state: unknown,
): Promise<AuthUser> {
  const service = services[provider];
  if (!service) throw new Error(`login-not-available:${provider}`);
  return service.finish(code, state);
}
