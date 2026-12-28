import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** "denied" means the server said no; "unreachable" says nothing about the login. */
type RefreshResult = "ok" | "denied" | "unreachable";

let refreshPromise: Promise<RefreshResult> | null = null;

async function requestNewToken(): Promise<RefreshResult> {
  const refresh = getRefreshToken();
  try {
    const res = refresh
      ? await fetch(`${API_URL}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refresh }),
        })
      : await fetch("/api/v1/auth/session/refresh", { method: "POST" });
    if (res.status === 401) return "denied";
    if (!res.ok) return "unreachable";
    const data: { access_token: string; refresh_token?: string } = await res.json();
    setTokens(data.access_token, data.refresh_token ?? null);
    return "ok";
  } catch {
    return "unreachable";
  }
}

export async function refreshLogin(): Promise<RefreshResult> {
  refreshPromise ??= requestNewToken().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/** Why a request failed, in words for staff. Anything but a clear "no" is the connection. */
export function errorReason(error: unknown): string {
  if (error instanceof ApiRequestError && error.status >= 400 && error.status < 500) {
    return error.message;
  }
  return "Check your internet connection.";
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
  retried = false,
): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(options.headers);

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401 && !retried) {
    const refreshed = await refreshLogin();
    if (refreshed === "ok") return api<T>(path, options, true);
    if (refreshed === "unreachable") {
      throw new ApiRequestError("Can't connect. Check your internet and try again.", 0);
    }
    clearTokens();
    // Someone opening a new sign-in link must not be sent away from it.
    if (typeof window !== "undefined" && window.location.pathname !== "/join") {
      window.location.href = "/login";
    }
    throw new ApiRequestError("Session expired", 401);
  }

  if (!res.ok) {
    let message = "Request failed";
    try {
      const err = await res.json();
      if (typeof err.detail === "string") {
        message = err.detail;
      } else if (Array.isArray(err.detail)) {
        message = err.detail
          .map((item: { msg?: string }) => item.msg)
          .filter(Boolean)
          .join("; ") || message;
      }
    } catch {
      // ignore
    }
    throw new ApiRequestError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
