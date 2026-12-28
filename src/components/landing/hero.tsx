"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Play, RotateCcw, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import {
  DEFAULT_SCORING_WEIGHTS,
  MATCH_BAND_META,
  recalculateWithWeights,
} from "@/lib/scoring/weights";
import type { CategoryScore, ScoringWeights } from "@/types/analysis";

const PREVIEW_CATEGORIES: CategoryScore[] = [
  {
    id: "skills",
    label: "Skills Alignment",
    rawScore: 86,
    weight: 0.45,
    weightedScore: 38.7,
    matchedItems: [],
    partialItems: [],
    missingItems: [],
    rationale: "",
  },
  {
    id: "experience",
    label: "Relevant Experience",
    rawScore: 81,
    weight: 0.25,
    weightedScore: 20.3,
    matchedItems: [],
    partialItems: [],
    missingItems: [],
    rationale: "",
  },
  {
    id: "keywords",
    label: "Keyword Coverage",
    rawScore: 79,
    weight: 0.2,
    weightedScore: 15.8,
    matchedItems: [],
    partialItems: [],
    missingItems: [],
    rationale: "",
  },
  {
    id: "education",
    label: "Education & Quals",
    rawScore: 100,
    weight: 0.1,
    weightedScore: 10,
    matchedItems: [],
    partialItems: [],
    missingItems: [],
    rationale: "",
  },
];

export function Hero() {
  const [weights, setWeights] = useState<ScoringWeights>({ ...DEFAULT_SCORING_WEIGHTS });

  const live = useMemo(() => recalculateWithWeights(PREVIEW_CATEGORIES, weights), [weights]);
  const bandMeta = MATCH_BAND_META[live.matchBand];

  const isCustom =
    Math.abs(weights.skills - DEFAULT_SCORING_WEIGHTS.skills) > 0.001 ||
    Math.abs(weights.experience - DEFAULT_SCORING_WEIGHTS.experience) > 0.001 ||
    Math.abs(weights.keywords - DEFAULT_SCORING_WEIGHTS.keywords) > 0.001 ||
    Math.abs(weights.education - DEFAULT_SCORING_WEIGHTS.education) > 0.001;

  return (
    <section className="relative overflow-hidden border-b border-hairline">
      <div
        aria-hidden="true"
        className="bg-arch-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_40%,transparent_100%)]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div className="flex flex-col items-start gap-6">
          <Badge tone="teal" className="px-3 py-1">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Explainable ATS Scoring · Zero Guesswork</span>
          </Badge>

          <h1 className="font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
            Know your true fit before you hit{" "}
            <span className="text-teal-700 dark:text-teal-400">Apply.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-ink-secondary sm:text-lg">
            SignalATS parses PDF, DOCX, or pasted resumes in memory, extracts structured job
            requirements via Ollama or Gemini, and computes a{" "}
            <strong className="font-semibold text-ink">transparent weighted match score</strong>{" "}
            in pure TypeScript—with truthful coaching grounded strictly in your real experience.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/analyze" className={buttonClasses({ variant: "primary", size: "lg" })}>
              <span>Analyze Your Resume</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/analyze?demo=fullstack-strong"
              className={buttonClasses({ variant: "secondary", size: "lg" })}
            >
              <Play className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
              <span>Try Sample Demo</span>
            </Link>
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-xs font-medium text-ink-muted">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              No account required
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Zero resume storage
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              Never fabricates claims
            </li>
          </ul>
        </div>

        {/* Interactive Deterministic Rubric Preview */}
        <div className="rounded-2xl border border-hairline bg-card p-6 shadow-[0_12px_40px_-16px_rgba(13,21,32,0.12)] dark:shadow-none">
          <div className="flex items-start justify-between gap-4 border-b border-hairline pb-4">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                Live Rubric Preview
              </p>
              <h2 className="mt-1 font-display text-lg font-semibold text-ink">
                Full-Stack Engineer
              </h2>
            </div>
            <div className="text-right">
              <div className="font-mono text-4xl font-semibold leading-none tracking-tight text-ink tabular-nums">
                {live.overallScore}
                <span className="text-base font-normal text-ink-muted">/100</span>
              </div>
              <span
                className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${bandMeta.badgeBg}`}
              >
                {bandMeta.shortLabel} Match
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {live.categories.map((cat) => {
              const weightPct = Math.round(cat.weight * 100);
              return (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor={`hero-weight-${cat.id}`}
                      className="font-medium text-ink"
                    >
                      {cat.label}
                    </label>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="text-ink-muted">{cat.rawScore} raw</span>
                      <span className="text-ink-muted">·</span>
                      <span className="font-medium text-teal-700 dark:text-teal-400">
                        {weightPct}% wt
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      id={`hero-weight-${cat.id}`}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(weights[cat.id] * 100)}
                      onChange={(e) =>
                        setWeights((prev) => ({
                          ...prev,
                          [cat.id]: Number(e.target.value) / 100,
                        }))
                      }
                      className="rubric-slider flex-1"
                    />
                    <span className="w-10 text-right font-mono text-xs text-ink-secondary tabular-nums">
                      +{cat.weightedScore.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-hairline pt-4 text-xs">
            <p className="text-ink-muted">
              Drag any slider—scores recalculate deterministically in real time.
            </p>
            {isCustom && (
              <button
                type="button"
                onClick={() => setWeights({ ...DEFAULT_SCORING_WEIGHTS })}
                className="inline-flex shrink-0 items-center gap-1 font-medium text-teal-700 hover:underline dark:text-teal-400 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
