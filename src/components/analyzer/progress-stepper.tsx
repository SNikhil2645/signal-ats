"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const STAGES = [
  {
    title: "Validating document & security checks",
    detail: "Checking file format, magic bytes, size limits, and input sanitization",
  },
  {
    title: "Extracting readable resume text",
    detail: "Running in-memory parser and verifying extraction quality",
  },
  {
    title: "Structuring job requirements & resume facts",
    detail: "LLM Call #1 returning Zod-validated JSON schema",
  },
  {
    title: "Computing deterministic weighted ATS score",
    detail: "Matching canonical skill aliases, keywords, and responsibilities in TypeScript",
  },
  {
    title: "Drafting truthful, evidence-grounded coaching",
    detail: "LLM Call #2 anchoring strengths, gaps, and rewrites to verified facts",
  },
];

export function ProgressStepper() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setActiveIndex(1), 650),
      setTimeout(() => setActiveIndex(2), 1800),
      setTimeout(() => setActiveIndex(3), 5500),
      setTimeout(() => setActiveIndex(4), 7200),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-2xl rounded-2xl border border-hairline bg-card p-6 sm:p-8"
    >
      <div className="flex items-center gap-3 border-b border-hairline pb-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-teal-700 dark:text-teal-400">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-lg font-semibold text-ink">
            Analyzing your resume alignment…
          </h2>
          <p className="text-xs text-ink-secondary">
            Local models may take 15–45 seconds. Please keep this tab open.
          </p>
        </div>
      </div>

      <ol className="mt-6 space-y-4">
        {STAGES.map((stage, idx) => {
          const isDone = idx < activeIndex;
          const isActive = idx === activeIndex;
          return (
            <li
              key={stage.title}
              className={cn(
                "flex items-start gap-3.5 rounded-xl border p-3.5 transition-colors",
                isActive
                  ? "border-brand-border bg-brand-soft/60"
                  : isDone
                    ? "border-hairline bg-subtle/40"
                    : "border-transparent opacity-55"
              )}
            >
              <div className="mt-0.5 shrink-0">
                {isDone ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : isActive ? (
                  <Loader2 className="h-5 w-5 animate-spin text-teal-700 dark:text-teal-400" aria-hidden="true" />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-hairline-strong font-mono text-[10px] text-ink-muted">
                    {idx + 1}
                  </span>
                )}
              </div>
              <div className="space-y-0.5">
                <p
                  className={cn(
                    "text-sm font-medium",
                    isActive ? "text-ink" : isDone ? "text-ink-secondary" : "text-ink-muted"
                  )}
                >
                  {stage.title}
                </p>
                <p className="text-xs text-ink-muted">{stage.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
