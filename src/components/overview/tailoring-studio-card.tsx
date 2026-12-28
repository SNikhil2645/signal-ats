"use client";

import { useState } from "react";
import { ArrowRight, Download, Eye, Loader2, Wand2 } from "lucide-react";
import { DiffPreviewModal } from "@/components/tailor/diff-preview-modal";
import { downloadTailoredResumePdf } from "@/components/tailor/pdf-export";
import { ResumeSheetPreview } from "@/components/tailor/resume-sheet-preview";
import { useSignalATS } from "@/context/signal-ats-context";
import { cn } from "@/lib/utils";

export function TailoringStudioCard() {
  const {
    analysisResult,
    tailorOptions,
    setTailorOptions,
    tailorDraft,
    isTailoring,
    runTailor,
    activeTailoredResume,
    liveTailorComparison,
  } = useSignalATS();

  const [diffOpen, setDiffOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const missingKwCount = analysisResult.keywords.missing.length;
  const currentScore =
    liveTailorComparison?.original.overallScore ?? analysisResult.overallScore;
  const projectedScore =
    liveTailorComparison?.tailored.overallScore ?? analysisResult.overallScore;
  const delta = liveTailorComparison?.delta ?? 0;

  const handleTailorAndExport = async () => {
    setExporting(true);
    setStatusMsg(null);
    try {
      let targetResume = activeTailoredResume;
      if (!tailorDraft) {
        const created = await runTailor();
        targetResume = created?.tailoredResume ?? targetResume;
      }
      if (!targetResume) {
        setStatusMsg("Upload or select a resume first.");
        return;
      }
      const fileName = await downloadTailoredResumePdf({
        resume: targetResume,
        targetRole: analysisResult.jobSummary.roleTitle,
        singlePage: tailorOptions.singlePage,
      });
      setStatusMsg(`Exported ${fileName}`);
      setTimeout(() => setStatusMsg(null), 3500);
    } catch {
      setStatusMsg("Export failed — open Tailor Studio for print fallback.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="glass-panel rounded-2xl p-5">
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-brand">
              <Wand2 className="h-3 w-3" aria-hidden="true" />
              AI Resume Tailoring Studio · One-Click PDF Export
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              Tailor resume to target Job Description using your real data &amp; essential keywords.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1.2fr_0.8fr] sm:items-center">
          {/* Left Side: Target JD + Optimization Toggles + Score Uplift */}
          <div className="space-y-3.5">
            <div className="glass-subcard rounded-xl px-3 py-2">
              <p className="font-mono text-[9px] uppercase tracking-wider text-ink-muted">
                Active Target JD
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-ink">
                {analysisResult.jobSummary.roleTitle}
                {analysisResult.jobSummary.companyName
                  ? ` · ${analysisResult.jobSummary.companyName}`
                  : ""}
              </p>
            </div>

            {/* Optimization Toggle Switches */}
            <div className="space-y-2">
              <button
                type="button"
                role="switch"
                aria-checked={tailorOptions.integrateKeywords}
                onClick={() =>
                  setTailorOptions((p) => ({ ...p, integrateKeywords: !p.integrateKeywords }))
                }
                className="glass-subcard flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:border-hairline-strong cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink">Add Essential Keywords</p>
                  <p className="font-mono text-[10px] text-ink-muted">
                    {missingKwCount} missing keyword{missingKwCount === 1 ? "" : "s"} tracked
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors",
                    tailorOptions.integrateKeywords
                      ? "border-teal-400 bg-teal-400"
                      : "border-hairline-strong bg-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow transition-transform mt-px",
                      tailorOptions.integrateKeywords ? "translate-x-4" : "translate-x-0.5 bg-slate-400"
                    )}
                  />
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={tailorOptions.tailorBullets}
                onClick={() =>
                  setTailorOptions((p) => ({ ...p, tailorBullets: !p.tailorBullets }))
                }
                className="glass-subcard flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors hover:border-hairline-strong cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink">Tailor Experience Bullets</p>
                  <p className="font-mono text-[10px] text-ink-muted">
                    Truthful reframing only
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors",
                    tailorOptions.tailorBullets
                      ? "border-teal-400 bg-teal-400"
                      : "border-hairline-strong bg-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-slate-950 shadow transition-transform mt-px",
                      tailorOptions.tailorBullets ? "translate-x-4" : "translate-x-0.5 bg-slate-400"
                    )}
                  />
                </span>
              </button>
            </div>

            {/* Projected Score Uplift Bar (computed live by pure TypeScript scorer) */}
            <div className="glass-subcard rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-ink-secondary">Projected Score Uplift</span>
                <span
                  className={cn(
                    "rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums",
                    delta > 0
                      ? "border-emerald-400/30 bg-emerald-400/12 text-emerald-500 dark:text-emerald-300"
                      : "border-hairline bg-subtle text-ink-muted"
                  )}
                >
                  {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} pts
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5 font-mono text-sm tabular-nums">
                <span className="text-ink-muted">{currentScore}</span>
                <ArrowRight className="h-3 w-3 text-brand" aria-hidden="true" />
                <span className="text-base font-bold text-ink">{projectedScore}</span>
                <span className="text-xs text-ink-muted">/ 100</span>
              </div>
              <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-slate-500/45 transition-all duration-300"
                  style={{ width: `${Math.min(100, currentScore)}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${Math.min(100, projectedScore)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right Side: Miniature Single-Page White ATS Resume Thumbnail + Buttons */}
          <div className="flex flex-col items-center gap-3">
            <div className="w-full max-w-[148px]">
              {activeTailoredResume ? (
                <ResumeSheetPreview resume={activeTailoredResume} mini />
              ) : (
                <div className="aspect-[8.5/11] w-full rounded-lg border border-hairline bg-white/90" />
              )}
            </div>

            <button
              type="button"
              disabled={exporting || isTailoring}
              onClick={handleTailorAndExport}
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-teal-400 px-3 text-[11px] font-semibold text-slate-950 shadow-[0_0_20px_rgba(45,212,191,0.22)] transition-colors hover:bg-teal-300 disabled:opacity-60 cursor-pointer"
            >
              {exporting || isTailoring ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Tailor Resume &amp; Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setDiffOpen(true)}
              className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-xl border border-hairline-strong bg-subtle px-3 text-[11px] font-medium text-ink transition-colors hover:border-brand/50 hover:bg-brand-soft cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>Preview Tailored Edits</span>
            </button>
          </div>
        </div>

        <p className="mt-3.5 border-t border-hairline pt-2.5 text-center font-mono text-[10px] text-ink-muted">
          {statusMsg ?? "In-memory compilation · ATS-compliant selectable text PDF · Direct export"}
        </p>
      </div>

      <DiffPreviewModal
        open={diffOpen}
        onClose={() => setDiffOpen(false)}
        onExportPdf={handleTailorAndExport}
      />
    </>
  );
}
