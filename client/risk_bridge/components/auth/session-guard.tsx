"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

type SessionResult = {
  data?: { session?: { token?: string } } | null;
};

export function SessionGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      if (!authClient) {
        router.replace("/sign-in");
        return;
      }
      try {
        const result = (await authClient.getSession()) as unknown as SessionResult;
        if (!active) return;
        if (!result.data?.session?.token) {
          router.replace("/sign-in");
          return;
        }
        setReady(true);
      } catch {
        if (active) router.replace("/sign-in");
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080b] text-[12px] text-slate-400">
        Checking session…
      </div>
    );
  }

  return <>{children}</>;
}
