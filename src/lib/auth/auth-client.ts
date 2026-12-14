"use client";

import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";

const apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "");

export const authClient = createAuthClient({
  baseURL: apiBase,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [jwtClient()],
});

export const { useSession, signIn, signUp, signOut } = authClient;
