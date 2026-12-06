"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const navGroups = [
  {
    label: "Overview",
    items: [{ label: "Overview", href: "/dashboard" }],
  },
  {
    label: "Risk Management",
    items: [
      { label: "Risk Register", href: "/risks" },
      { label: "Risk Matrix", href: "/risk-matrix" },
    ],
  },
  {
    label: "Security",
    items: [
      { label: "Security Alerts", href: "/alerts" },
      { label: "Incidents", href: "/incidents" },
    ],
  },
  {
    label: "Compliance",
    items: [{ label: "Frameworks", href: "/frameworks" }],
  },
  {
    label: "Intelligence",
    items: [
      { label: "AI GRC Analysis", href: "/ai-analysis" },
      { label: "Scan History", href: "/scan-history" },
    ],
  },
];

function NavItem({
  label,
  href,
  active,
  compact,
}: {
  label: string;
  href: string;
  active?: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-colors duration-200",
        compact ? "whitespace-nowrap" : "",
        active
          ? "border border-ink-600 bg-ink-800 text-ink-100"
          : "border border-transparent text-ink-400 hover:text-ink-200",
      )}
    >
      <span className="flex items-center gap-2.5">
        <span
          className={cn(
            "size-1.5 rounded-full",
            active ? "bg-ink-900" : "bg-ink-800",
          )}
        />
        {label}
      </span>
    </Link>
  );
}

export function DashboardShell({
  children,
  title = "Overview",
  subtitle = "Security & compliance posture",
}: {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  async function signOut() {
    if (authClient) {
      await authClient.signOut();
    }
    router.replace("/sign-in");
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#101011] text-ink-100">
      <div className="relative z-10 flex min-h-screen">
        <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-ink-700 bg-[#101011]/80 px-4 py-5 lg:flex">
          <div className="flex items-center gap-3 px-2">
            <div className="grid size-8 place-items-center rounded-lg border border-ink-600 bg-ink-800 text-ink-100">
              <span className="font-sans text-[11px] font-bold">RB</span>
            </div>
            <div className="leading-none">
              <div className="font-sans text-sm font-semibold text-ink-100">
                RiskBridge
              </div>
              <div className="mt-1 text-[9px] tracking-[0.18em] text-ink-500 uppercase">
                GRC Intelligence
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-5">
            {navGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3 text-[9px] tracking-[0.22em] text-ink-500 uppercase">
                  {group.label}
                </p>
                <nav className="mt-2 space-y-1">
                  {group.items.map((item) => (
                    <NavItem
                      key={item.label}
                      {...item}
                      active={pathname === item.href}
                    />
                  ))}
                </nav>
              </div>
            ))}
          </div>

          <div className="mt-auto rounded-xl border border-ink-700 bg-ink-900 p-3">
            <Badge
              variant="outline"
              className="h-5 border-ink-600 bg-ink-800 px-2 text-[9px] tracking-[0.12em] text-ink-100! uppercase"
            >
              MVP · AI-assisted GRC
            </Badge>
            <div className="mt-2 space-y-1 text-[10px] leading-4 text-ink-400">
              <p>Live tenant data</p>
              <p>199 framework controls</p>
              <p>Human-controlled validation</p>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-ink-700 bg-[#101011]/70 px-5 sm:px-8">
            <div>
              <h1 className="font-sans text-lg font-medium tracking-tight text-ink-100">
                {title}
              </h1>
              <p className="mt-0.5 text-[11px] text-ink-500">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-ink-700 bg-ink-900 px-3 py-1.5 sm:flex">
                <span className="size-1.5 rounded-full bg-ink-900" />
                <span className="text-[11px] text-ink-400">
                  System operational
                </span>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rb-hover rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-[11px] text-ink-300 hover:border-ink-600"
              >
                Sign Out
              </button>
              <div className="grid size-8 place-items-center rounded-full border border-ink-700 bg-ink-900 font-sans text-[11px] text-ink-200">
                AN
              </div>
            </div>
          </header>

          <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-ink-700 px-5 py-2.5 lg:hidden">
            {navGroups.flatMap((group) =>
              group.items.map((item) => (
                <NavItem
                  key={item.label}
                  {...item}
                  compact
                  active={pathname === item.href}
                />
              )),
            )}
          </div>

          <main className="flex-1 px-5 py-7 sm:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
