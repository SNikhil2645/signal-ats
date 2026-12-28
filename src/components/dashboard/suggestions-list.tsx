"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ListChecks,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { FeedbackResult } from "@/lib/validation/schemas";

interface SuggestionsListProps {
  feedback: FeedbackResult;
}

const SEVERITY_TONE = {
  high: "danger",
  medium: "warning",
  low: "neutral",
} as const;

export function SuggestionsList({ feedback }: SuggestionsListProps) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((curr) => (curr === idx ? null : curr)), 1800);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="space-y-6">
      {/* Truthfulness Guarantee Strip */}
      <div className="flex items-start gap-3 rounded-xl border border-brand-border bg-brand-soft px-4 py-3 text-xs text-ink-secondary">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-ink">Zero-fabrication policy:</strong> Rewrite
          suggestions only clarify work already present in your resume. Missing skills are listed
          separately as honest learning or project gaps—never claims to invent.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Strengths */}
        <Card className="print-break-avoid">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <CardTitle>Evidence-Backed Strengths</CardTitle>
            </div>
            <CardDescription>What already aligns strongly with the target role.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {feedback.strengths.length === 0 ? (
              <p className="text-xs italic text-ink-muted">No clear strengths extracted.</p>
            ) : (
              feedback.strengths.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="rounded-xl border border-hairline bg-subtle/40 p-3.5"
                >
                  <h4 className="text-sm font-semibold text-ink">{item.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    {item.evidence}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Honest Priority Gaps */}
        <Card className="print-break-avoid">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <CardTitle>Honest Priority Gaps</CardTitle>
            </div>
            <CardDescription>
              Missing requirements framed honestly as skill-building or targeting advice.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {feedback.priorityGaps.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                No critical alignment gaps identified.
              </p>
            ) : (
              feedback.priorityGaps.map((gap, idx) => (
                <div
                  key={`${gap.skillOrRequirement}-${idx}`}
                  className="space-y-2 rounded-xl border border-hairline bg-subtle/40 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-ink">{gap.skillOrRequirement}</h4>
                    <Badge tone={SEVERITY_TONE[gap.severity]} className="capitalize">
                      {gap.severity}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">{gap.honestNote}</p>
                  <p className="rounded-lg border border-hairline bg-card px-3 py-2 text-xs text-ink">
                    <span className="font-semibold text-teal-700 dark:text-teal-400">
                      Honest next step:{" "}
                    </span>
                    {gap.howToAddress}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bullet Rewrite Suggestions */}
      {feedback.rewriteSuggestions.length > 0 && (
        <Card className="print-break-avoid">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <CardTitle>Truthful Reframing & Rewrite Suggestions</CardTitle>
            </div>
            <CardDescription>
              Side-by-side phrasing improvements anchored strictly to your existing experience.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {feedback.rewriteSuggestions.map((item, idx) => {
              const isCopied = copiedIdx === idx;
              return (
                <div
                  key={`${item.section}-${idx}`}
                  className="rounded-xl border border-hairline bg-subtle/30 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                      {item.section}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.suggestedImprovement, idx)}
                      className="no-print inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-card px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy suggested</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                    <div className="rounded-lg border border-hairline bg-card p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                        Current Framing
                      </p>
                      <p className="text-xs leading-relaxed text-ink-secondary">
                        {item.currentFraming}
                      </p>
                    </div>

                    <div className="hidden items-center justify-center md:flex">
                      <ArrowRight className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                    </div>

                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                        Suggested Improvement
                      </p>
                      <p className="text-xs font-medium leading-relaxed text-ink">
                        {item.suggestedImprovement}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <p className="text-ink-secondary">
                      <strong className="font-medium text-ink">Why it helps:</strong>{" "}
                      {item.rationale}
                    </p>
                    {item.targetKeywords.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {item.targetKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="rounded border border-hairline bg-card px-1.5 py-0.5 font-mono text-[10px] text-ink-muted"
                          >
                            +{kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Ordered Truthful Action Plan */}
      {feedback.truthfulActionPlan.length > 0 && (
        <Card className="print-break-avoid">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <CardTitle>Truthful Action Plan</CardTitle>
            </div>
            <CardDescription>Prioritized steps you can execute immediately.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2.5">
              {feedback.truthfulActionPlan.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-hairline bg-subtle/40 px-4 py-3 text-sm text-ink"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 font-mono text-[11px] font-semibold text-white dark:bg-teal-400 dark:text-slate-950">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
