"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, Check, Download, X } from "lucide-react";
import { useSignalATS } from "@/context/signal-ats-context";
import { cn } from "@/lib/utils";

interface DiffPreviewModalProps {
  open: boolean;
  onClose: () => void;
  onExportPdf: () => void;
}

export function DiffPreviewModal({ open, onClose, onExportPdf }: DiffPreviewModalProps) {
  const {
    tailorDraft,
    acceptedChangeIds,
    toggleChangeAccepted,
    liveTailorComparison,
    analysisResult,
  } = useSignalATS();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const orig = liveTailorComparison?.original.overallScore ?? analysisResult.overallScore;
  const proj = liveTailorComparison?.tailored.overallScore ?? analysisResult.overallScore;
  const delta = liveTailorComparison?.delta ?? 0;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Preview tailored resume edits"
      onClick={onClose}
    >
      <div
        className="glass-panel flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-hairline-strong"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-ink">
              Tailored Edits Preview
            </h2>
            <p className="mt-0.5 font-mono text-xs text-ink-secondary tabular-nums">
              Score uplift: {orig} → <strong className="text-brand">{proj}</strong> / 100{" "}
              <span className="text-emerald-400">
                ({delta >= 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} pts)
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="thin-scroll flex-1 space-y-3 overflow-y-auto p-5">
          {!tailorDraft || tailorDraft.changes.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-muted">
              No tailored edits generated yet. Open the full Tailor & Export Studio to generate edits.
            </p>
          ) : (
            tailorDraft.changes.map((chg) => {
              const accepted = acceptedChangeIds.has(chg.id);
              return (
                <div
                  key={chg.id}
                  className={cn(
                    "rounded-xl border p-4",
                    accepted ? "border-brand-border bg-brand-soft/40" : "border-hairline bg-subtle/40 opacity-70"
                  )}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-medium uppercase text-brand">
                      {chg.section} · {chg.targetLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleChangeAccepted(chg.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer",
                        accepted
                          ? "border-emerald-400/35 bg-emerald-400/15 text-emerald-300"
                          : "border-hairline bg-subtle text-ink-secondary"
                      )}
                    >
                      {accepted && <Check className="h-3 w-3" aria-hidden="true" />}
                      {accepted ? "Included" : "Skipped"}
                    </button>
                  </div>
                  <p className="text-xs line-through text-ink-muted">{chg.original}</p>
                  <p className="mt-1.5 text-xs font-medium text-ink">{chg.suggested}</p>
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3.5">
          <Link
            href="/tailor"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
          >
            <span>Open full split-pane Tailor Studio</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={() => {
              onClose();
              onExportPdf();
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-400 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-teal-300 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Vector PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
