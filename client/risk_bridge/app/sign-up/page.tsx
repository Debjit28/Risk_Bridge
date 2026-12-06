"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { currentJwt, isAuthConfigured, requireAuthClient } from "@/lib/auth-client";
import { provisionCurrentUser } from "@/lib/api";

function friendlyError(error: unknown): string {
  if (error instanceof Error) {
    const code = (error as { code?: string }).code;
    if (code === "user_exists" || code === "USER_ALREADY_EXISTS") {
      return "An account with that email already exists. Sign in instead.";
    }
    return error.message || "Could not create the account. Please try again.";
  }
  return "Could not create the account. Please try again.";
}

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const client = requireAuthClient();
      await client.signUp.email({ name, email, password });
      await currentJwt();
      await provisionCurrentUser();
      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(friendlyError(caught));
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#101011] text-ink-100">
      <div className="relative z-10 flex min-h-screen items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <div className="mb-7 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="grid size-8 place-items-center rounded-lg border border-ink-600 bg-ink-800 font-sans text-[11px] font-bold text-ink-100">
                RB
              </div>
              <div className="leading-none">
                <div className="font-sans text-sm font-semibold text-ink-100">
                  RiskBridge
                </div>
                <div className="mt-1 text-[9px] tracking-[0.18em] text-ink-500 uppercase">
                  GRC Intelligence
                </div>
              </div>
            </Link>
            <Badge
              variant="outline"
              className="h-5 border-ink-600 bg-ink-800 px-2 text-[9px] tracking-[0.12em] text-ink-100! uppercase"
            >
              Demo mode
            </Badge>
          </div>

          <div className="rb-glass rounded-3xl p-7 sm:p-8">
            <p className="text-[10px] tracking-[0.22em] text-ink-100 uppercase">
              Create account
            </p>
            <h1 className="mt-3 font-sans text-2xl tracking-[-0.03em] text-ink-100">
              Join RiskBridge
            </h1>
            <p className="mt-2 text-[12px] leading-5 text-ink-400">
              Your account and session are managed by Neon Auth. RiskBridge never
              stores your password.
            </p>

            {!isAuthConfigured ? (
              <div className="mt-6 rounded-xl border border-ink-600 bg-ink-900 p-4 text-[12px] text-ink-100">
                Neon Auth is not configured in this frontend build. Rebuild with
                NEXT_PUBLIC_NEON_AUTH_URL.
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-7 space-y-4">
                <div>
                  <label
                    htmlFor="name"
                    className="text-[11px] tracking-[0.08em] text-ink-400 uppercase"
                  >
                    Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="RiskBridge Demo"
                    className="mt-2 w-full rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-ink-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="text-[11px] tracking-[0.08em] text-ink-400 uppercase"
                  >
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="demo@riskbridge.local"
                    className="mt-2 w-full rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-ink-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="text-[11px] tracking-[0.08em] text-ink-400 uppercase"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    className="mt-2 w-full rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-ink-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="text-[11px] tracking-[0.08em] text-ink-400 uppercase"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="••••••••"
                    className="mt-2 w-full rounded-xl border border-ink-700 bg-ink-900 px-4 py-3 text-[13px] text-ink-100 outline-none transition-colors placeholder:text-ink-500 focus:border-ink-600"
                  />
                </div>

                {error ? (
                  <div className="rounded-xl border border-ink-600 bg-ink-900 p-3 text-[12px] text-ink-100">
                    {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className="rb-hover w-full rounded-xl border border-ink-600 bg-ink-200 px-5 py-3 text-[13px] font-semibold text-[#101011] hover:bg-ink-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Creating account…" : "Create account"}
                </button>
              </form>
            )}

            <p className="mt-6 text-center text-[11px] text-ink-500">
              Already have an account?{" "}
              <Link href="/sign-in" className="text-ink-100 hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
