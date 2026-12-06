"use client";

import type { ReactNode } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const API_DOCS = "http://localhost:8000/docs";

const navLinks = [
  { label: "Platform", href: "#platform" },
  { label: "Frameworks", href: "#frameworks" },
  { label: "AI Mapping", href: "#ai-mapping" },
  { label: "Architecture", href: "#architecture" },
];

const pipeline = [
  {
    step: "01",
    title: "Security Alerts",
    detail: "Ingest and preserve Wazuh-style findings with tenant isolation.",
  },
  {
    step: "02",
    title: "Incident Triage",
    detail: "Convert a reviewed signal into a structured incident.",
  },
  {
    step: "03",
    title: "AI-Assisted Mapping",
    detail: "Rerank framework candidates and surface relevant controls.",
  },
  {
    step: "04",
    title: "Risk & Compliance Visibility",
    detail: "Track risks and framework context in one register.",
  },
];

const flowSteps = [
  {
    title: "Security Signal",
    detail: "Wazuh-style alert, preserved as evidence",
  },
  {
    title: "Incident Triage",
    detail: "Human converts the alert into an incident",
  },
  {
    title: "AI Control Mapping",
    detail: "Nemotron ranks 199 framework candidates",
  },
];

const suggestedControls = [
  { code: "DE.CM-01", title: "Continuous Monitoring" },
  { code: "RS.MA-04", title: "Incident Management" },
];

const mappingFlow = [
  "Incident Context",
  "199 Framework Candidates",
  "Nemotron Reranking",
  "Top Relevant Controls",
  "Human Validation",
];

const architecture = [
  "Security Sources",
  "FastAPI",
  "PostgreSQL / Neon",
  "Framework Catalog",
  "Nemotron",
  "Analyst Review",
];

function Tag({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "rb-hover h-6 rounded-full border-ink-700 bg-ink-900 px-3 text-[10px] font-medium tracking-[0.14em] text-ink-300! uppercase",
        className,
      )}
    >
      {children}
    </Badge>
  );
}

function Nav() {
  return (
    <header className="sticky top-0 z-50 px-4 pt-4 sm:px-6">
      <div className="rb-glass mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl px-4 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="grid size-7 place-items-center rounded-lg border border-ink-600 bg-ink-800 text-ink-100">
            <span className="font-sans text-[11px] font-bold tracking-tight">RB</span>
          </div>
          <div className="leading-none">
            <div className="font-sans text-sm font-semibold tracking-tight text-ink-100">
              RiskBridge
            </div>
            <div className="mt-1 text-[9px] tracking-[0.2em] text-ink-500 uppercase">
              GRC Intelligence
            </div>
          </div>
        </div>

        <nav className="hidden items-center gap-7 text-[13px] text-ink-400 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="transition-colors duration-200 hover:text-ink-100"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={API_DOCS}
            className="hidden text-[13px] text-ink-400 transition-colors duration-200 hover:text-ink-100 sm:block"
          >
            API Docs
          </a>
          <Link
            href="/dashboard"
            className="rb-hover rounded-lg border border-ink-600 bg-ink-800 px-3.5 py-2 text-[12px] font-medium text-ink-100 hover:border-ink-600 hover:bg-ink-800"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    </header>
  );
}

function HeroVisual() {
  return (
    <div className="rb-glass relative rounded-[26px] p-4 sm:p-5">
      <div className="flex items-center justify-between border-b border-ink-700 pb-3">
        <div className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-ink-800" />
          <span className="size-1.5 rounded-full bg-ink-800" />
          <span className="size-1.5 rounded-full bg-ink-800" />
        </div>
        <span className="text-[9px] tracking-[0.22em] text-ink-500 uppercase">
          Product flow visualization
        </span>
      </div>

      <div className="mt-4 rounded-2xl border border-ink-700 bg-[#161617]/60 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] tracking-[0.22em] text-ink-500 uppercase">
              Security incident
            </p>
            <h2 className="mt-2 font-sans text-base leading-snug font-medium text-ink-100 sm:text-lg">
              SSH brute force activity detected
            </h2>
          </div>
          <Tag className="border-ink-600 bg-ink-800 text-ink-100!">High</Tag>
        </div>

        <div className="mt-5 ml-1.5 space-y-4 border-l border-ink-700 pl-6">
          {flowSteps.map((step) => (
            <div key={step.title} className="relative">
              <span className="absolute -left-[30px] top-1 size-2 rounded-full bg-ink-500 ring-4 ring-ink-700" />
              <p className="text-[13px] font-medium text-ink-200">{step.title}</p>
              <p className="mt-0.5 text-[11px] text-ink-500">{step.detail}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-ink-700 bg-ink-900 p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[9px] tracking-[0.2em] text-ink-500 uppercase">
              AI control mapping
            </p>
            <Tag className="border-ink-700 bg-ink-900 text-ink-400!">
              Suggested
            </Tag>
          </div>
          <div className="space-y-2">
            {suggestedControls.map((control) => (
              <div
                key={control.code}
                className="rb-hover flex items-center gap-3 rounded-lg border border-ink-700 bg-[#161617]/70 px-3 py-2.5"
              >
                <span className="font-mono text-[12px] text-ink-100">
                  {control.code}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-ink-200">
                  {control.title}
                </span>
                <span className="hidden text-[10px] text-ink-500 sm:block">
                  NIST CSF 2.0
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-3 text-[10px] leading-relaxed text-ink-500">
          Illustrative workflow based on existing RiskBridge concepts. Not live API
          output.
        </p>
      </div>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  copy,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-[10px] tracking-[0.24em] text-ink-100 uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-3 font-sans text-3xl leading-tight tracking-[-0.03em] text-ink-100 sm:text-4xl">
        {title}
      </h2>
      {copy ? <p className="mt-4 text-sm leading-6 text-ink-400">{copy}</p> : null}
    </div>
  );
}

function PipelineSection() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeading
        eyebrow="Platform"
        title="A continuous path from signal to oversight."
        copy="Four connected stages, each backed by structured RiskBridge data."
      />
      <div className="mt-10 grid gap-3 md:grid-cols-4">
        {pipeline.map((item) => (
          <div
            key={item.step}
            className="rb-glass rb-hover rounded-2xl p-5 hover:border-ink-600"
          >
            <span className="font-mono text-[11px] tracking-[0.2em] text-ink-300">
              {item.step}
            </span>
            <h3 className="mt-4 font-sans text-[15px] font-medium text-ink-100">
              {item.title}
            </h3>
            <p className="mt-2 text-[12px] leading-5 text-ink-400">{item.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FrameworkSection() {
  const cards = [
    {
      name: "NIST CSF 2.0",
      count: "106",
      unit: "active outcomes",
      detail:
        "Official NIST CSF 2.0 subcategories, seeded as a versioned framework catalog.",
      marker: "Official source",
    },
    {
      name: "ISO/IEC 27001:2022",
      count: "93",
      unit: "Annex A controls",
      detail:
        "Structured third-party summaries of Annex A controls for mapping and analysis.",
      marker: "Third-party summaries",
    },
  ];

  return (
    <section id="frameworks" className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeading
        eyebrow="Framework intelligence"
        title="Two catalogs. One mapping surface."
        copy="RiskBridge keeps framework reference data separate from tenant assessment data."
      />
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <div key={card.name} className="rb-glass rb-hover rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-sans text-lg font-medium text-ink-100">
                {card.name}
              </h3>
              <Tag className="text-ink-400!">{card.marker}</Tag>
            </div>
            <div className="mt-8 flex items-end gap-3">
              <span className="font-sans text-6xl leading-none tracking-[-0.05em] text-ink-100">
                {card.count}
              </span>
              <span className="pb-1 text-[12px] tracking-wide text-ink-400">
                {card.unit}
              </span>
            </div>
            <p className="mt-5 max-w-md text-[13px] leading-6 text-ink-400">
              {card.detail}
            </p>
            {card.marker === "Third-party summaries" ? (
              <p className="mt-3 text-[11px] text-ink-500">
                ISO summaries are not official normative ISO text.
              </p>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

function AiMappingSection() {
  return (
    <section id="ai-mapping" className="mx-auto max-w-7xl px-6 py-20">
      <SectionHeading
        eyebrow="AI-assisted mapping"
        title="Ranking is automated. Judgment stays human."
      />

      <div className="rb-glass mt-10 rounded-3xl p-5 sm:p-8">
        <div className="grid gap-3 md:grid-cols-5">
          {mappingFlow.map((label, index) => (
            <div key={label} className="relative">
              <div className="rb-hover h-full rounded-2xl border border-ink-700 bg-ink-900 p-4">
                <span className="font-mono text-[10px] text-ink-300">
                  0{index + 1}
                </span>
                <p className="mt-3 text-[12px] leading-snug font-medium text-ink-200">
                  {label}
                </p>
              </div>
              {index < mappingFlow.length - 1 ? (
                <span className="absolute -right-2.5 top-1/2 hidden text-ink-500 md:block">
                  →
                </span>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-ink-700 bg-ink-900 p-6 sm:p-8">
          <Tag className="border-ink-600 bg-ink-800 text-ink-100!">
            NVIDIA Nemotron 3.5 Rerank 8B
          </Tag>
          <p className="mt-5 font-sans text-2xl leading-snug tracking-[-0.02em] text-ink-100 sm:text-3xl">
            AI ranks relevance. Humans validate compliance decisions.
          </p>
          <p className="mt-3 max-w-2xl text-[13px] leading-6 text-ink-400">
            One reranking request scores every seeded control. The highest-ranked
            results are stored as suggestions only — no mapping becomes validated
            without an analyst.
          </p>
        </div>
      </div>
    </section>
  );
}

function ArchitectureStrip() {
  return (
    <section id="architecture" className="mx-auto max-w-7xl px-6 py-12">
      <div className="rb-glass rounded-2xl px-5 py-6">
        <p className="text-[10px] tracking-[0.24em] text-ink-500 uppercase">
          Architecture
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-3">
          {architecture.map((item, index) => (
            <div key={item} className="flex items-center gap-3">
              <span className="rounded-lg border border-ink-700 bg-ink-900 px-3 py-1.5 text-[11px] text-ink-300">
                {item}
              </span>
              {index < architecture.length - 1 ? (
                <span className="text-[11px] text-ink-500">→</span>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mx-auto max-w-7xl px-6 pt-8 pb-14">
      <div className="flex flex-col gap-6 border-t border-ink-700 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-sans text-sm font-semibold text-ink-100">RiskBridge</p>
          <p className="mt-1 text-[11px] text-ink-500">
            Continuous GRC &amp; Compliance Intelligence
          </p>
        </div>
        <div className="flex items-center gap-6 text-[12px] text-ink-400">
          <a href={API_DOCS} className="transition-colors hover:text-ink-100">
            API Documentation
          </a>
          <Link href="/dashboard" className="transition-colors hover:text-ink-100">
            Dashboard
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function RiskBridgeLanding() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#101011] text-ink-100">
      <div className="relative z-10 flex min-h-screen flex-col">
        <Nav />

        <main className="flex-1">
          <section
            id="platform"
            className="mx-auto grid max-w-7xl gap-12 px-6 pt-16 pb-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-center lg:pt-24"
          >
            <div>
              <Tag className="border-ink-600 bg-ink-900 text-ink-100!">
                Continuous GRC &amp; Compliance Intelligence
              </Tag>
              <h1 className="mt-6 font-sans text-5xl leading-[1.04] tracking-[-0.045em] text-ink-100 sm:text-6xl xl:text-[68px]">
                Turn security signals into{" "}
                <span className="text-ink-100">
                  compliance intelligence.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-ink-400 sm:text-lg">
                RiskBridge converts security alerts into incidents and uses
                AI-assisted control mapping to surface relevant NIST CSF 2.0 and
                ISO/IEC 27001:2022 controls — while validation stays
                human-controlled.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/dashboard"
                  className="rb-hover rounded-xl border border-ink-600 bg-ink-200 px-5 py-3 text-[13px] font-semibold text-[#101011] hover:bg-ink-900"
                >
                  Open Dashboard
                </Link>
                <a
                  href={API_DOCS}
                  className="rb-hover rounded-xl border border-ink-700 bg-ink-900 px-5 py-3 text-[13px] font-medium text-ink-200 hover:border-ink-600"
                >
                  Explore API
                </a>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-[9px] tracking-[0.2em] text-ink-500 uppercase">
                  Framework aligned
                </span>
                <Tag>NIST CSF 2.0</Tag>
                <Tag>ISO/IEC 27001:2022</Tag>
                <Tag>NVIDIA Nemotron</Tag>
              </div>
            </div>

            <HeroVisual />
          </section>

          <PipelineSection />
          <FrameworkSection />
          <AiMappingSection />
          <ArchitectureStrip />
        </main>

        <Footer />
      </div>
    </div>
  );
}
