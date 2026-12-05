"use client";

import { currentJwt } from "@/lib/auth-client";

export async function protectedFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await currentJwt();
  return fetch(`/api/protected${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function provisionCurrentUser(): Promise<void> {
  const response = await protectedFetch("/auth/provision", { method: "POST" });
  if (!response.ok) {
    throw new Error("Could not provision the local RiskBridge user");
  }
}
