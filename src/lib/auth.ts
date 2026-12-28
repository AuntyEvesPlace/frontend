// Link sign-ins keep a short-lived access token here; the long-lived session is an
// HttpOnly cookie. OAuth sign-ins also keep a refresh token here.
const ACCESS_KEY = "aep_access_token";
const REFRESH_KEY = "aep_refresh_token";
const SIGNED_OUT_KEY = "aep_signed_out";

function read(key: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(key);
}

export const getAccessToken = () => read(ACCESS_KEY);
export const getRefreshToken = () => read(REFRESH_KEY);

export function setTokens(access: string, refresh: string | null): void {
  localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
  else localStorage.removeItem(REFRESH_KEY);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

/** End this browser's cookie session. Returns false if the server was not reached. */
async function endCookieSession(): Promise<boolean> {
  try {
    const res = await fetch("/api/v1/auth/session/logout", { method: "POST" });
    return res.ok;
  } catch {
    return false;
  }
}

/** Sign out here now, and remember to finish on the server if it can't be reached. */
export async function signOut(): Promise<void> {
  clearTokens();
  localStorage.setItem(SIGNED_OUT_KEY, "1");
  await finishSignOut();
}

/** Returns true while a sign-out is still waiting for the server. */
export async function finishSignOut(): Promise<boolean> {
  if (!read(SIGNED_OUT_KEY)) return false;
  if (!(await endCookieSession())) return true;
  localStorage.removeItem(SIGNED_OUT_KEY);
  return false;
}

/** Save an OAuth sign-in, replacing any earlier link sign-in. */
export async function saveTokenLogin(access: string, refresh: string): Promise<void> {
  await signOut();
  setTokens(access, refresh);
}

/** Save a link sign-in. Its session cookie has already been set. */
export function saveLinkLogin(access: string): void {
  localStorage.removeItem(SIGNED_OUT_KEY);
  setTokens(access, null);
}

export type LoginProvider = "google" | "microsoft" | "yahoo";

export function getLoginUrl(provider: LoginProvider): string {
  const base = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
  return `${base}/api/v1/auth/${provider}/login`;
}
