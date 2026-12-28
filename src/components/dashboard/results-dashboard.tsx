"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FilePlus2,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Wand2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { useSignalATS } from "@/context/signal-ats-context";
import { buildMarkdownReport, downloadJsonFile } from "@/lib/export-report";
import { SAMPLE_SCENARIOS } from "@/lib/sample-data";
import {
  DEFAULT_SCORING_WEIGHTS,
  MATCH_BAND_META,
  recalculateWithWeights,
} from "@/lib/scoring/weights";
import { cn, formatDateTime, formatDuration } from "@/lib/utils";
import type { AnalysisResult } from "@/lib/validation/schemas";
import { AlignmentSummary } from "./alignment-summary";
import { BreakdownChart } from "./breakdown-chart";
import { KeywordCoverage } from "./keyword-coverage";
import { ScoreGauge } from "./score-gauge";
import { SkillsMatrix } from "./skills-matrix";
import { SuggestionsList } from "./suggestions-list";

interface ResultsDashboardProps {
  result: AnalysisResult;
  onReset: () => void;
  activeDemoId?: string | null;
  onSelectDemo?: (demoId: string) => void;
}

export function ResultsDashboard({
  result,
  onReset,
  activeDemoId = null,
  onSelectDemo,
}: ResultsDashboardProps) {
  const { weights, setWeights, resetWeights } = useSignalATS();
  const [weightsOpen, setWeightsOpen] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  const recalculated = useMemo(
    () => recalculateWithWeights(result.categories, weights),
    [result.categories, weights]
  );

  const isCustomWeights =
    Math.abs(weights.skills - DEFAULT_SCORING_WEIGHTS.skills) > 0.001 ||
    Math.abs(weights.experience - DEFAULT_SCORING_WEIGHTS.experience) > 0.001 ||
    Math.abs(weights.keywords - DEFAULT_SCORING_WEIGHTS.keywords) > 0.001 ||
    Math.abs(weights.education - DEFAULT_SCORING_WEIGHTS.education) > 0.001;

  const displayResult: AnalysisResult = useMemo(
    () => ({
      ...result,
      overallScore: recalculated.overallScore,
      matchBand: recalculated.matchBand,
      categories: recalculated.categories,
    }),
    [result, recalculated]
  );

  const bandMeta = MATCH_BAND_META[displayResult.matchBand];

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownReport(displayResult));
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadJson = () => {
    const slug = displayResult.jobSummary.roleTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40);
    downloadJsonFile(`signalats-${slug || "report"}.json`, displayResult);
  };

  return (
    <div className="space-y-6">
      {/* Sample Demo Switcher Banner */}
      {result.meta.provider === "sample" && onSelectDemo && (
        <div className="no-print flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-soft/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">
              Interactive Sample Report Mode
            </p>
            <p className="text-xs text-ink-secondary">
              Switch scenarios to see how the deterministic scoring engine handles different match bands.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_SCENARIOS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setWeights({ ...DEFAULT_SCORING_WEIGHTS });
                  onSelectDemo(s.id);
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  activeDemoId === s.id
                    ? "border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950"
                    : "border-hairline-strong bg-card text-ink-secondary hover:text-ink"
                )}
              >
                {s.label} ({s.score})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Low / Medium Parse Confidence Alert */}
      {result.meta.confidenceNote && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <strong className="font-semibold">
              Parse confidence ({result.meta.confidence}):{" "}
            </strong>
            {result.meta.confidenceNote}
          </div>
        </div>
      )}

      {/* Hero Summary Row */}
      <div className="glass-panel print-break-avoid rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <ScoreGauge
              score={displayResult.overallScore}
              matchBand={displayResult.matchBand}
            />

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex rounded-full border px-3 py-0.5 text-xs font-semibold ${bandMeta.badgeBg}`}
                >
                  {bandMeta.label}
                </span>
                <Badge
                  tone={
                    result.meta.confidence === "high"
                      ? "neutral"
                      : result.meta.confidence === "medium"
                        ? "warning"
                        : "danger"
                  }
                  className="capitalize"
                >
                  {result.meta.confidence} confidence
                </Badge>
                {isCustomWeights && (
                  <Badge tone="teal">Custom weights active</Badge>
                )}
              </div>

              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {result.jobSummary.roleTitle}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-ink-secondary">
                {bandMeta.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 font-mono text-[11px] text-ink-muted">
                <span>
                  {result.meta.fileName ?? `${result.meta.fileType.toUpperCase()} resume`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{result.meta.wordCount} words</span>
                <span aria-hidden="true">·</span>
                <span>
                  {result.meta.provider} ({result.meta.model})
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatDuration(result.meta.processingMs)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDateTime(result.meta.analyzedAt)}</span>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="no-print flex flex-wrap gap-2 lg:flex-col lg:items-stretch lg:min-w-[190px]">
            <Link
              href="/tailor"
              className={buttonClasses({ variant: "primary", size: "sm", className: "w-full" })}
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tailor &amp; Export PDF</span>
            </Link>
            <Button variant="secondary" size="sm" onClick={onReset}>
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Analyze Another</span>
            </Button>
            <Button
              variant={weightsOpen ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setWeightsOpen((prev) => !prev)}
              className="border border-hairline"
              aria-expanded={weightsOpen}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{weightsOpen ? "Hide Rubric Weights" : "Tune Rubric Weights"}</span>
            </Button>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCopyMarkdown}
                className="flex-1"
                title="Copy report as Markdown"
              >
                {copiedMd ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>MD</span>
                  </>
                )}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownloadJson}
                className="flex-1"
                title="Download structured JSON report"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>JSON</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
                className="flex-1"
                title="Print or save as PDF"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>PDF</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Collapsible Deterministic "What-If" Weight Tuner */}
        {weightsOpen && (
          <div className="no-print mt-6 border-t border-hairline pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-ink">
                  Interactive Scoring Rubric Weights
                </h2>
                <p className="text-xs text-ink-muted">
                  Adjust category importance for this role. Weights auto-normalize to 100% and recalculate deterministically.
                </p>
              </div>
              {isCustomWeights && (
                <Button variant="ghost" size="sm" onClick={resetWeights}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset defaults</span>
                </Button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recalculated.categories.map((cat) => (
                <div
                  key={cat.id}
                  className="space-y-2 rounded-xl border border-hairline bg-subtle/40 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`dash-weight-${cat.id}`} className="font-medium text-ink">
                      {cat.label.replace(" & Qualifications", "")}
                    </label>
                    <span className="font-mono font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                      {Math.round(cat.weight * 100)}%
                    </span>
                  </div>
                  <input
                    id={`dash-weight-${cat.id}`}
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
                    className="rubric-slider w-full"
                  />
                  <div className="flex justify-between font-mono text-[10px] text-ink-muted tabular-nums">
                    <span>Raw: {cat.rawScore}</span>
                    <span>+{cat.weightedScore.toFixed(1)} pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Analytics Grid */}
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <BreakdownChart categories={displayResult.categories} />
        <KeywordCoverage keywords={result.keywords} />
      </div>

      <SkillsMatrix skills={result.skills} />

      <AlignmentSummary candidate={result.candidate} jobSummary={result.jobSummary} />

      <SuggestionsList feedback={result.feedback} />
    </div>
  );
}
