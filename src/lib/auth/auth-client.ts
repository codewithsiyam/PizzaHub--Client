"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient, oneTimeTokenClient } from "better-auth/client/plugins";

const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "");
export const AUTH_BEARER_STORAGE_KEY = "pizzahub_ba_bearer";

export function clearStoredAuthBearer(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(AUTH_BEARER_STORAGE_KEY);
  }
}

export const authClient = createAuthClient({
  baseURL: apiBase,
  fetchOptions: {
    credentials: "include",
    auth: {
      type: "Bearer",
      token: () =>
        typeof window !== "undefined"
          ? window.localStorage.getItem(AUTH_BEARER_STORAGE_KEY) || ""
          : "",
    },
    onSuccess(ctx) {
      const authToken = ctx.response.headers.get("set-auth-token");
      if (authToken && typeof window !== "undefined") {
        window.localStorage.setItem(AUTH_BEARER_STORAGE_KEY, authToken);
      }
    },
  },
  plugins: [jwtClient(), oneTimeTokenClient()],
});

export const { useSession, signIn, signUp } = authClient;

let activeOttPromise: Promise<void> | null = null;

export function hasPendingOtt(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has("ott");
}

export function consumePendingOtt(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (activeOttPromise) return activeOttPromise;

  const params = new URLSearchParams(window.location.search);
  const ott = params.get("ott");
  if (!ott) return Promise.resolve();

  params.delete("ott");
  const cleanQuery = params.toString();
  const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}`;
  window.history.replaceState({}, "", cleanUrl);

  activeOttPromise = (async () => {
    try {
      await authClient.oneTimeToken.verify({ token: ott });
    } catch {
      // Fall back to existing cookie session if OTT was already exchanged
    } finally {
      activeOttPromise = null;
    }
  })();

  return activeOttPromise;
}

export async function signOut() {
  clearStoredAuthBearer();
  return authClient.signOut();
}
