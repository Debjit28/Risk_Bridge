"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Overview", href: "/dashboard" },
  { label: "Risk Register", href: "/risks" },
  { label: "Security Alerts" },
  { label: "Incidents" },
  { label: "Frameworks" },
  { label: "AI GRC Analysis", href: "/ai-analysis" },
  { label: "Scan History", href: "/scan-history" },
];

function NavItem({
  label,
  href,
  active,
  compact,
}: {
  label: string;
  href?: string;
  active?: boolean;
  compact?: boolean;
}) {
  const classes = cn(
    "flex items-center justify-between rounded-lg px-3 py-2 text-[13px] transition-colors duration-200",
    compact ? "whitespace-nowrap" : "",
    active
      ? "border border-sky-300/20 bg-sky-400/10 text-sky-100"
      : "border border-transparent text-slate-400",
  );

  const content = (
    <>
      <span className="flex items-center gap-2.5">
        <span
          className={cn(
            "size-1.5 rounded-full",
            active ? "bg-sky-300" : "bg-white/15",
          )}
        />
        {label}
      </span>
      {!active && !compact ? (
        <span className="text-[9px] tracking-[0.12em] text-slate-600 uppercase">
          Soon
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <span className={cn(classes, "cursor-default")} aria-disabled="true">
      {content}
    </span>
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
    <div className="relative min-h-screen overflow-hidden bg-[#07080b] text-slate-100">
      <div className="rb-grid pointer-events-none absolute inset-0" />
      <div className="rb-noise pointer-events-none absolute inset-0" />

      <div className="relative z-10 flex min-h-screen">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-white/[0.07] bg-[#090b10]/80 px-4 py-5 backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-3 px-2">
            <div className="grid size-8 place-items-center rounded-lg border border-sky-300/25 bg-sky-400/10 text-sky-200">
              <span className="font-heading text-[11px] font-bold">RB</span>
            </div>
            <div className="leading-none">
              <div className="font-heading text-sm font-semibold text-white">
                RiskBridge
              </div>
              <div className="mt-1 text-[9px] tracking-[0.18em] text-slate-500 uppercase">
                GRC Intelligence
              </div>
            </div>
          </div>

          <p className="mt-9 px-3 text-[9px] tracking-[0.22em] text-slate-600 uppercase">
            Workspace
          </p>
          <nav className="mt-3 space-y-1">
            {navItems.map((item) => (
              <NavItem
                key={item.label}
                {...item}
                active={item.href ? pathname === item.href : false}
              />
            ))}
          </nav>

          <div className="mt-auto rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
            <Badge
              variant="outline"
              className="h-5 border-sky-300/20 bg-sky-400/10 px-2 text-[9px] tracking-[0.12em] text-sky-200! uppercase"
            >
              Demo mode
            </Badge>
            <div className="mt-2 space-y-1 text-[10px] leading-4 text-slate-400">
              <p>Live backend analysis</p>
              <p>199 framework controls</p>
              <p>AI-assisted mapping</p>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#090b10]/70 px-5 backdrop-blur-xl sm:px-8">
            <div>
              <h1 className="font-heading text-lg font-medium tracking-tight text-white">
                {title}
              </h1>
              <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 sm:flex">
                <span className="size-1.5 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.7)]" />
                <span className="text-[11px] text-slate-400">
                  System operational
                </span>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="rb-hover rounded-lg border border-white/[0.1] bg-white/[0.035] px-3 py-1.5 text-[11px] text-slate-300 hover:border-sky-300/25"
              >
                Sign Out
              </button>
              <div className="grid size-8 place-items-center rounded-full border border-white/[0.1] bg-white/[0.04] font-heading text-[11px] text-slate-200">
                AN
              </div>
            </div>
          </header>

          <div className="flex shrink-0 gap-2 overflow-x-auto border-b border-white/[0.07] px-5 py-2.5 lg:hidden">
            {navItems.map((item) => (
              <NavItem key={item.label} {...item} compact />
            ))}
          </div>

          <main className="flex-1 px-5 py-7 sm:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
