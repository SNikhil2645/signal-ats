"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Command,
  Menu,
  ScanLine,
  X,
} from "lucide-react";
import { useSignalATS } from "@/context/signal-ats-context";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

const NAV_TABS = [
  { href: "/", label: "Overview", match: (p: string) => p === "/" },
  { href: "/analyze", label: "Analyzer", match: (p: string) => p === "/analyze" },
  {
    href: "/analyze?demo=fullstack-strong",
    label: "Sample Reports",
    match: () => false,
  },
  {
    href: "/tailor",
    label: "Tailor & Export",
    match: (p: string) => p === "/tailor",
  },
];

function formatProviderLabel(provider: "ollama" | "gemini", model: string): string {
  if (provider === "gemini") {
    const clean = model
      .replace(/^gemini-/, "Gemini ")
      .replace(/-flash$/, " Flash")
      .replace(/-pro$/, " Pro");
    return `${clean} · Active`;
  }
  return `Ollama (${model}) · Local`;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    providerStatus,
    scenarios,
    activeScenarioId,
    selectScenario,
    analysisResult,
    setCommandPaletteOpen,
  } = useSignalATS();

  const [mobileOpen, setMobileOpen] = useState(false);

  const seniorityLabel =
    analysisResult.jobSummary.seniorityLevel === "unspecified"
      ? "Any Level"
      : `${analysisResult.jobSummary.seniorityLevel.charAt(0).toUpperCase()}${analysisResult.jobSummary.seniorityLevel.slice(1)}`;

  const handleRoleChange = (id: string) => {
    selectScenario(id);
    if (pathname === "/analyze") {
      router.replace(`/analyze?demo=${id}`, { scroll: false });
    }
  };

  return (
    <header className="no-print sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div className="glass-panel mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 rounded-2xl px-3 sm:px-4">
        {/* Left: Wordmark + Tailor Suite badge + Live Provider Status */}
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg pr-1 font-display text-[15px] font-bold tracking-tight text-ink shrink-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-[0_0_16px_rgba(45,212,191,0.35)]">
              <ScanLine className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            </span>
            <span>
              Signal<span className="text-brand">ATS</span>
            </span>
          </Link>

          <span className="hidden items-center rounded-full border border-brand-border bg-brand-soft px-2 py-0.5 font-mono text-[10px] font-medium text-brand lg:inline-flex">
            Tailor Suite
          </span>

          {providerStatus && (
            <span
              className="hidden items-center gap-1.5 rounded-full border border-hairline bg-subtle px-2.5 py-0.5 font-mono text-[10px] text-ink-secondary xl:inline-flex"
              title={`Active server AI provider: ${providerStatus.provider} (${providerStatus.model})`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]"
                aria-hidden="true"
              />
              {formatProviderLabel(providerStatus.provider, providerStatus.model)}
            </span>
          )}
        </div>

        {/* Center: Segmented Tab Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 rounded-xl border border-hairline bg-subtle p-1 md:flex"
        >
          {NAV_TABS.map((tab) => {
            const active = tab.match(pathname);
            return (
              <Link
                key={tab.label}
                href={tab.href}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap",
                  active
                    ? "bg-brand-soft text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ring-1 ring-brand-border"
                    : "text-ink-secondary hover:text-ink hover:bg-subtle"
                )}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Role dropdown, seniority pill, ⌘K trigger, Theme toggle, CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative hidden items-center xl:flex">
            <label htmlFor="nav-role-select" className="visually-hidden">
              Target role scenario
            </label>
            <select
              id="nav-role-select"
              value={activeScenarioId}
              onChange={(e) => handleRoleChange(e.target.value)}
              className="h-8 appearance-none rounded-lg border border-hairline bg-subtle pr-7 pl-2.5 text-xs font-medium text-ink transition-colors hover:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-brand/40 cursor-pointer"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-slate-100">
                  {s.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-muted"
              aria-hidden="true"
            />
          </div>

          <span className="hidden rounded-full border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium text-ink-secondary 2xl:inline-flex">
            {seniorityLabel}
          </span>

          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open quick search (Command K)"
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-hairline bg-subtle px-2.5 font-mono text-[11px] text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink sm:inline-flex cursor-pointer"
          >
            <Command className="h-3 w-3" aria-hidden="true" />
            <span>K</span>
          </button>

          <ThemeToggle />

          <Link
            href="/analyze"
            className="hidden h-8 items-center gap-1.5 rounded-lg bg-teal-400 px-3 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(45,212,191,0.22)] transition-colors hover:bg-teal-300 sm:inline-flex whitespace-nowrap"
          >
            <span>Analyze Resume</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-subtle text-ink-secondary md:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="glass-panel mx-auto mt-2 max-w-[1440px] rounded-2xl p-3 md:hidden">
          <nav aria-label="Mobile navigation" className="grid gap-1">
            {NAV_TABS.map((tab) => {
              const active = tab.match(pathname);
              return (
                <Link
                  key={tab.label}
                  href={tab.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-soft text-ink ring-1 ring-brand-border"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  )}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 flex flex-col gap-2 border-t border-hairline pt-3">
            <label htmlFor="mobile-role-select" className="text-[11px] font-medium text-ink-muted">
              Target Role Scenario
            </label>
            <select
              id="mobile-role-select"
              value={activeScenarioId}
              onChange={(e) => {
                handleRoleChange(e.target.value);
                setMobileOpen(false);
              }}
              className="h-9 w-full rounded-lg border border-hairline bg-subtle px-3 text-xs font-medium text-ink"
            >
              {scenarios.map((s) => (
                <option key={s.id} value={s.id} className="bg-slate-900 text-slate-100">
                  {s.label} ({s.score}/100)
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between pt-1">
              {providerStatus ? (
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-ink-secondary">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {formatProviderLabel(providerStatus.provider, providerStatus.model)}
                </span>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setCommandPaletteOpen(true);
                }}
                className="font-mono text-[11px] text-brand"
              >
                ⌘K Quick Search
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
