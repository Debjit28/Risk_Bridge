"use client";

import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

const AUTH_URL = process.env.NEXT_PUBLIC_NEON_AUTH_URL ?? "";

export const isAuthConfigured = AUTH_URL.length > 0;

export const authClient = isAuthConfigured
  ? createAuthClient(AUTH_URL, {
      adapter: BetterAuthReactAdapter({
        fetchOptions: { credentials: "include" },
      }),
    })
  : null;

export function requireAuthClient() {
  if (!authClient) {
    throw new Error("Neon Auth is not configured for the frontend build");
  }
  return authClient;
}

type SessionResult = {
  data?: { session?: { token?: string } } | null;
};

export async function currentJwt(): Promise<string> {
  const client = requireAuthClient();
  const result = (await client.getSession()) as unknown as SessionResult;
  const token = result.data?.session?.token;
  if (!token) {
    throw new Error("No active Neon Auth session");
  }
  return token;
}
