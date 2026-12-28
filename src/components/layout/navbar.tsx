"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ScanLine, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/button";
import { ThemeToggle } from "./theme-toggle";

interface ProviderBadgeState {
  provider: "ollama" | "gemini";
  model: string;
}

export function Navbar() {
  const pathname = usePathname();
  const [providerInfo, setProviderInfo] = useState<ProviderBadgeState | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.status === "ok" && (data.provider === "ollama" || data.provider === "gemini")) {
          setProviderInfo({ provider: data.provider, model: data.model });
        }
      })
      .catch(() => {
        // Silent fallback in navbar
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-hairline/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg py-1 pr-2 font-display text-lg font-bold tracking-tight text-ink"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white shadow-xs dark:bg-teal-400 dark:text-slate-950">
              <ScanLine className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              Signal<span className="text-teal-700 dark:text-teal-400">ATS</span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-1 sm:flex">
            <Link
              href="/"
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                pathname === "/"
                  ? "bg-subtle text-ink"
                  : "text-ink-secondary hover:bg-subtle/60 hover:text-ink"
              )}
            >
              Overview
            </Link>
            <Link
              href="/analyze"
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                pathname === "/analyze"
                  ? "bg-subtle text-ink"
                  : "text-ink-secondary hover:bg-subtle/60 hover:text-ink"
              )}
            >
              Analyzer
            </Link>
            <Link
              href="/analyze?demo=fullstack-strong"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle/60 hover:text-ink"
            >
              Sample Reports
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {providerInfo && (
            <span
              className="hidden items-center gap-1.5 rounded-full border border-hairline bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-ink-secondary md:inline-flex"
              title={`Active server AI provider: ${providerInfo.provider} (${providerInfo.model})`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
              {providerInfo.provider === "ollama" ? "Ollama · local" : "Gemini · cloud"}
            </span>
          )}
          <ThemeToggle />
          <Link
            href="/analyze"
            className={buttonClasses({ variant: "primary", size: "sm", className: "h-9 px-3.5" })}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Analyze Resume</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
