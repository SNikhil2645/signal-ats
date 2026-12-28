"use client";

import { useSignalATS } from "@/context/signal-ats-context";
import { MATCH_BAND_META } from "@/lib/scoring/weights";
import { cn } from "@/lib/utils";
import type { CategoryId } from "@/types/analysis";

const ARC_CONFIG: Record<
  CategoryId,
  { radius: number; color: string; shortLabel: string }
> = {
  skills: { radius: 96, color: "#2dd4bf", shortLabel: "Skills" },
  experience: { radius: 80, color: "#34d399", shortLabel: "Exp" },
  keywords: { radius: 64, color: "#5eead4", shortLabel: "Keywords" },
  education: { radius: 48, color: "#94a3b8", shortLabel: "Edu" },
};

export function ScoreMatrixHub() {
  const { weightedView, analysisResult, isDemoMode } = useSignalATS();
  const band = MATCH_BAND_META[weightedView.matchBand];

  const size = 228;
  const center = size / 2;

  const byId = new Map(weightedView.categories.map((c) => [c.id, c]));
  const skillsPts = byId.get("skills")?.weightedScore ?? 0;
  const expPts = byId.get("experience")?.weightedScore ?? 0;
  const kwPts = byId.get("keywords")?.weightedScore ?? 0;
  const eduPts = byId.get("education")?.weightedScore ?? 0;

  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-brand">
            The &lsquo;True Fit&rsquo; Score Matrix Hub
          </p>
          <h2 className="mt-0.5 font-display text-base font-semibold text-ink">
            {analysisResult.jobSummary.roleTitle}
          </h2>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
            band.badgeBg
          )}
        >
          {band.label}
        </span>
      </div>

      {/* 4 Concentric Animated SVG Radial Progress Arcs */}
      <div className="my-3 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6">
        <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="-rotate-90"
            role="img"
            aria-label={`Concentric ATS matrix: overall score ${weightedView.overallScore} out of 100`}
          >
            {(["skills", "experience", "keywords", "education"] as CategoryId[]).map((id) => {
              const cfg = ARC_CONFIG[id];
              const cat = byId.get(id);
              const raw = Math.max(0, Math.min(100, cat?.rawScore ?? 0));
              const circ = 2 * Math.PI * cfg.radius;
              const offset = circ * (1 - raw / 100);

              return (
                <g key={id}>
                  <circle
                    cx={center}
                    cy={center}
                    r={cfg.radius}
                    fill="none"
                    stroke="var(--border-hairline)"
                    strokeWidth={8.5}
                  />
                  <circle
                    cx={center}
                    cy={center}
                    r={cfg.radius}
                    fill="none"
                    stroke={cfg.color}
                    strokeWidth={8.5}
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={offset}
                    style={{
                      opacity: (cat?.weight ?? 0) === 0 ? 0.25 : 0.95,
                      transition:
                        "stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease",
                    }}
                  />
                </g>
              );
            })}
          </svg>

          {/* Centered Score */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-3xl font-bold leading-none tracking-tight text-ink tabular-nums">
              {weightedView.overallScore}
            </span>
            <span className="mt-1 font-mono text-[10px] text-ink-muted">/ 100</span>
          </div>
        </div>

        {/* Arc Legend */}
        <ul className="grid w-full grid-cols-2 gap-2.5 sm:grid-cols-1">
          {(["skills", "experience", "keywords", "education"] as CategoryId[]).map((id) => {
            const cfg = ARC_CONFIG[id];
            const cat = byId.get(id);
            const wt = weightedView.weightPercentages[id];
            return (
              <li
                key={id}
                className="glass-subcard flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-2 font-medium text-ink">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cfg.color }}
                    aria-hidden="true"
                  />
                  {cfg.shortLabel}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                  <strong className="text-ink">{cat?.rawScore ?? 0}</strong> · {wt}%
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Exact Zero-Drift Linear Formula Row */}
      <div className="glass-subcard flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 rounded-xl px-3 py-2.5 font-mono text-[11px] tabular-nums text-ink-secondary">
        <span title="Skills contribution">
          <strong className="text-teal-400">{skillsPts.toFixed(1)}</strong>
          <span className="text-ink-muted"> Skl</span>
        </span>
        <span className="text-ink-muted">+</span>
        <span title="Experience contribution">
          <strong className="text-emerald-400">{expPts.toFixed(1)}</strong>
          <span className="text-ink-muted"> Exp</span>
        </span>
        <span className="text-ink-muted">+</span>
        <span title="Keywords contribution">
          <strong className="text-teal-300">{kwPts.toFixed(1)}</strong>
          <span className="text-ink-muted"> Kw</span>
        </span>
        <span className="text-ink-muted">+</span>
        <span title="Education contribution">
          <strong className="text-ink">{eduPts.toFixed(1)}</strong>
          <span className="text-ink-muted"> Edu</span>
        </span>
        <span className="text-ink-muted">=</span>
        <span className="rounded-md bg-brand-soft px-2 py-0.5 font-semibold text-brand">
          {weightedView.exactTotal.toFixed(1)} / 100
        </span>
        {isDemoMode && (
          <span className="ml-1 text-[9px] uppercase tracking-wider text-ink-muted">
            (Demo)
          </span>
        )}
      </div>
    </div>
  );
}
