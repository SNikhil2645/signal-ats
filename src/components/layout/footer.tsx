import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="no-print border-t border-hairline bg-card/60">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 font-medium text-ink-secondary">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>In-memory parsing · Zero stored resumes · Deterministic TypeScript scoring</span>
          </div>
          <p>
            SignalATS uses LLMs strictly for structured extraction and evidence-grounded coaching—never invented match percentages.
          </p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <Link href="/" className="hover:text-ink transition-colors">
            Overview
          </Link>
          <Link href="/analyze" className="hover:text-ink transition-colors">
            Analyzer
          </Link>
          <Link href="/analyze?demo=fullstack-strong" className="hover:text-ink transition-colors">
            Demo
          </Link>
        </div>
      </div>
    </footer>
  );
}
