"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useSignalATS } from "@/context/signal-ats-context";
import { MATCH_BAND_META } from "@/lib/scoring/weights";
import { cn } from "@/lib/utils";
import { downloadTailoredResumePdf } from "./pdf-export";
import { ResumeSheetPreview } from "./resume-sheet-preview";

export function TailorStudio() {
  const {
    analysisResult,
    isDemoMode,
    tailorDraft,
    isTailoring,
    tailorError,
    tailorOptions,
    setTailorOptions,
    acceptedChangeIds,
    toggleChangeAccepted,
    setAllChangesAccepted,
    editedChangeText,
    setEditedChangeTextForId,
    confirmedMissingKeywords,
    toggleConfirmedMissingKeyword,
    runTailor,
    activeTailoredResume,
    liveTailorComparison,
  } = useSignalATS();

  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const origScore = liveTailorComparison?.original.overallScore ?? analysisResult.overallScore;
  const tailScore = liveTailorComparison?.tailored.overallScore ?? analysisResult.overallScore;
  const delta = liveTailorComparison?.delta ?? 0;
  const matchedAfter = liveTailorComparison?.tailored.keywords.matched ?? analysisResult.keywords.matched;
  const missingAfter = liveTailorComparison?.tailored.keywords.missing ?? analysisResult.keywords.missing;
  const tailBandMeta = MATCH_BAND_META[liveTailorComparison?.tailored.matchBand ?? analysisResult.matchBand];

  const handleExportPdf = async () => {
    if (!activeTailoredResume) return;
    setIsExporting(true);
    setExportNotice(null);
    try {
      const fileName = await downloadTailoredResumePdf({
        resume: activeTailoredResume,
        targetRole: analysisResult.jobSummary.roleTitle,
        singlePage: tailorOptions.singlePage,
      });
      setExportNotice(`Downloaded ${fileName}`);
      setTimeout(() => setExportNotice(null), 3500);
    } catch {
      setExportNotice("Vector PDF export failed in this browser — use Print / Save PDF fallback.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1440px] px-3 py-6 sm:px-5 sm:py-8">
      {/* Live Score Ticker Bar */}
      <div className="no-print glass-panel mb-6 flex flex-col gap-4 rounded-2xl p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-brand-soft px-2.5 py-0.5 font-mono text-[10px] font-medium text-brand">
              <Wand2 className="h-3 w-3" aria-hidden="true" />
              Tailor & Export Studio
            </span>
            {isDemoMode && (
              <span className="rounded-full border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] text-ink-secondary">
                Sample Demo Active
              </span>
            )}
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {analysisResult.jobSummary.roleTitle}
            {analysisResult.jobSummary.companyName && (
              <span className="font-normal text-ink-secondary">
                {" "}· {analysisResult.jobSummary.companyName}
              </span>
            )}
          </h1>
        </div>

        {/* Original → Tailored Score Ticker */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-subcard flex items-center gap-3 rounded-xl px-4 py-2.5 font-mono tabular-nums">
            <div className="text-center">
              <p className="text-[9px] uppercase tracking-wider text-ink-muted">Original</p>
              <p className="text-lg font-semibold text-ink-secondary">{origScore}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-brand" aria-hidden="true" />
            <div className="text-center">
              <p className="text-[9px] uppercase tracking-wider text-ink-muted">Tailored</p>
              <p className="text-lg font-bold text-ink">{tailScore}</p>
            </div>
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                delta > 0
                  ? "border-emerald-400/30 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300"
                  : "border-hairline bg-subtle text-ink-secondary"
              )}
            >
              {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} pts
            </span>
            <span className={cn("hidden rounded-full border px-2.5 py-0.5 text-[10px] font-sans font-medium sm:inline-flex", tailBandMeta.badgeBg)}>
              {tailBandMeta.shortLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isTailoring}
              onClick={() => runTailor()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline-strong bg-subtle px-4 text-xs font-semibold text-ink transition-colors hover:border-brand/60 hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
            >
              {isTailoring ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              )}
              <span>{tailorDraft ? "Regenerate Tailored Edits" : "Generate Tailored Edits"}</span>
            </button>

            <button
              type="button"
              disabled={isExporting || !activeTailoredResume}
              onClick={handleExportPdf}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-teal-400 px-4 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(45,212,191,0.22)] transition-colors hover:bg-teal-300 disabled:opacity-50 cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Export Vector PDF</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              title="Print / Save as PDF fallback"
              aria-label="Print or save PDF fallback"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-subtle text-ink-secondary transition-colors hover:text-ink cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {exportNotice && (
        <div
          role="status"
          className="no-print mb-4 flex items-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-xs font-medium text-ink"
        >
          <CheckCircle2 className="h-4 w-4 text-brand shrink-0" aria-hidden="true" />
          <span>{exportNotice}</span>
        </div>
      )}

      {tailorError && (
        <div
          role="alert"
          className="no-print mb-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tailorError}</span>
        </div>
      )}

      {/* Keyword Coverage Summary Bar */}
      <div className="no-print mb-6 grid gap-3 sm:grid-cols-2">
        <div className="glass-panel flex items-center justify-between gap-3 rounded-xl px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              Matched Keywords After Tailoring ({matchedAfter.length})
            </p>
            <p className="mt-1 truncate text-xs text-ink-secondary">
              {matchedAfter.join(" · ") || "None yet"}
            </p>
          </div>
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
        </div>
        <div className="glass-panel flex items-center justify-between gap-3 rounded-xl px-4 py-3">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
              Remaining Missing Keywords ({missingAfter.length})
            </p>
            <p className="mt-1 truncate text-xs text-ink-secondary">
              {missingAfter.join(" · ") || "All JD keywords covered!"}
            </p>
          </div>
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Main Split-Pane Workspace */}
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        {/* Left Pane: Before/After Diff Editor + Missing Keyword Confirmation Picker */}
        <div className="no-print space-y-5">
          {/* Truthful Guardrail Strip */}
          <div className="flex items-start gap-2.5 rounded-xl border border-brand-border bg-brand-soft px-4 py-3 text-xs text-ink-secondary">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <p>
              <strong className="text-ink">Zero-fabrication guarantee:</strong> Every edit below
              only reframes existing work. Unverified JD keywords are held in the confirmation
              picker with checkboxes unchecked by default.
            </p>
          </div>

          {/* Changes Diff Editor */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Before / After Diff Editor
                </h2>
                <p className="text-xs text-ink-muted">
                  Toggle or edit any suggestion inline—your live PDF preview and score update instantly.
                </p>
              </div>
              {tailorDraft && tailorDraft.changes.length > 0 && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllChangesAccepted(true)}
                    className="rounded-lg border border-hairline bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    Accept all
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllChangesAccepted(false)}
                    className="rounded-lg border border-hairline bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    Reject all
                  </button>
                </div>
              )}
            </div>

            {!tailorDraft ? (
              <div className="rounded-xl border border-dashed border-hairline-strong p-6 text-center">
                <p className="text-sm font-medium text-ink">No tailored edits generated yet</p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Click <strong className="text-brand">Generate Tailored Edits</strong> above to
                  reframe your resume truthfully for this role, or head to{" "}
                  <Link href="/analyze" className="text-brand underline">
                    Analyzer
                  </Link>{" "}
                  to upload a resume first.
                </p>
              </div>
            ) : tailorDraft.changes.length === 0 ? (
              <div className="rounded-xl border border-hairline bg-subtle p-5 text-xs text-ink-secondary">
                No truthful phrasing edits were generated for this role (major skill/seniority gap
                flagged). See the confirmation picker below only if you genuinely hold missing skills.
              </div>
            ) : (
              <div className="space-y-4">
                {tailorDraft.changes.map((change) => {
                  const accepted = acceptedChangeIds.has(change.id);
                  const currentValue = editedChangeText[change.id] ?? change.suggested;
                  return (
                    <div
                      key={change.id}
                      className={cn(
                        "rounded-xl border p-4 transition-colors",
                        accepted
                          ? "border-brand-border bg-brand-soft/40"
                          : "border-hairline bg-subtle/40 opacity-75"
                      )}
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-brand">
                            {change.section}
                          </span>
                          <span className="text-xs font-medium text-ink">{change.targetLabel}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleChangeAccepted(change.id)}
                          aria-pressed={accepted}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                            accepted
                              ? "border-emerald-400/35 bg-emerald-400/15 text-emerald-600 dark:text-emerald-300"
                              : "border-hairline-strong bg-subtle text-ink-secondary hover:text-ink"
                          )}
                        >
                          {accepted && <Check className="h-3 w-3" aria-hidden="true" />}
                          <span>{accepted ? "Accepted" : "Rejected"}</span>
                        </button>
                      </div>

                      <div className="mb-2.5 rounded-lg border border-hairline bg-black/5 p-2.5 dark:bg-black/25">
                        <p className="mb-0.5 font-mono text-[9px] uppercase tracking-wider text-ink-muted">
                          Before
                        </p>
                        <p className="text-xs leading-relaxed text-ink-secondary">{change.original}</p>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-${change.id}`}
                          className="block font-mono text-[9px] uppercase tracking-wider text-emerald-600 dark:text-emerald-300"
                        >
                          After (editable inline)
                        </label>
                        <textarea
                          id={`edit-${change.id}`}
                          value={currentValue}
                          onChange={(e) => setEditedChangeTextForId(change.id, e.target.value)}
                          rows={3}
                          className="w-full resize-y rounded-lg border border-hairline-strong bg-card px-3 py-2 text-xs leading-relaxed text-ink focus:outline-none focus:ring-2 focus:ring-brand/40"
                        />
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span className="text-ink-muted">{change.reason}</span>
                        {change.keywordsAdded.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {change.keywordsAdded.map((kw) => (
                              <span
                                key={kw}
                                className="rounded border border-brand-border bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] text-brand"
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
              </div>
            )}
          </div>

          {/* Missing Keywords Requiring Explicit Confirmation */}
          {tailorDraft && tailorDraft.missingRequiresConfirmation.length > 0 && (
            <div className="glass-panel rounded-2xl p-5">
              <div className="mb-3 flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-sm font-semibold text-ink">
                    Missing Keywords Requiring Confirmation
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    These JD terms were <strong className="text-ink">not detected</strong> in your
                    resume. Only check a box if you genuinely have this skill/experience.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {tailorDraft.missingRequiresConfirmation.map((kw) => {
                  const checked = confirmedMissingKeywords.includes(kw);
                  return (
                    <label
                      key={kw}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        checked
                          ? "border-brand-border bg-brand-soft text-ink"
                          : "border-amber-400/30 bg-amber-400/10 text-amber-700 dark:text-amber-300"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleConfirmedMissingKeyword(kw)}
                        className="h-3.5 w-3.5 rounded accent-teal-400"
                      />
                      <span>{kw}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Pane: Live Single-Page ATS Resume Preview */}
        <div className="space-y-4">
          <div className="no-print glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div>
              <p className="font-display text-sm font-semibold text-ink">
                Live ATS-Compliant Resume Sheet
              </p>
              <p className="text-[11px] text-ink-muted">
                Pure single-column vector text · Standard headings · Selectable PDF export
              </p>
            </div>

            <label className="inline-flex items-center gap-2.5 text-xs font-medium text-ink cursor-pointer">
              <span>Single-Page Compact Mode</span>
              <input
                type="checkbox"
                checked={tailorOptions.singlePage}
                onChange={(e) =>
                  setTailorOptions((prev) => ({ ...prev, singlePage: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-teal-400"
              />
            </label>
          </div>

          <div className="glass-panel rounded-2xl p-4 sm:p-6 print:border-0 print:bg-white print:p-0 print:shadow-none">
            {activeTailoredResume ? (
              <ResumeSheetPreview
                resume={activeTailoredResume}
                compact={tailorOptions.singlePage}
              />
            ) : (
              <p className="py-12 text-center text-xs text-ink-muted">
                Upload a resume or load a sample scenario to preview your ATS-compliant sheet.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
