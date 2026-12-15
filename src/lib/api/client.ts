"use client";

import { authClient } from "@/lib/auth/auth-client";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function getBetterAuthJwt(): Promise<string | null> {
  try {
    const res = await authClient.token();
    return res.data?.token || null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {}
): Promise<T> {
  const { requireAuth = false, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers);

  if (!headers.has("Content-Type") && fetchOptions.body && !(fetchOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (requireAuth && !headers.has("Authorization")) {
    const jwt = await getBetterAuthJwt();
    if (jwt) {
      headers.set("Authorization", `Bearer ${jwt}`);
    }
  }

  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...fetchOptions,
    headers,
    cache: "no-store",
    credentials: "include",
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errObj = data as { message?: string; error?: string } | null;
    throw new ApiError(
      res.status,
      errObj?.message || errObj?.error || `Request failed with status ${res.status}`
    );
  }

  return data as T;
}
