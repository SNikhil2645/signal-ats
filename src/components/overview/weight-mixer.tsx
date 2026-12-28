"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import { useSignalATS } from "@/context/signal-ats-context";
import { DEFAULT_SCORING_WEIGHTS } from "@/lib/scoring/weights";
import type { CategoryId } from "@/types/analysis";

export function WeightMixer() {
  const {
    analysisResult,
    weights,
    setWeights,
    resetWeights,
    weightedView,
  } = useSignalATS();

  const byId = new Map(weightedView.categories.map((c) => [c.id, c]));

  const isCustom =
    Math.abs(weights.skills - DEFAULT_SCORING_WEIGHTS.skills) > 0.001 ||
    Math.abs(weights.experience - DEFAULT_SCORING_WEIGHTS.experience) > 0.001 ||
    Math.abs(weights.keywords - DEFAULT_SCORING_WEIGHTS.keywords) > 0.001 ||
    Math.abs(weights.education - DEFAULT_SCORING_WEIGHTS.education) > 0.001;

  const updateWeight = (id: CategoryId, value: number) => {
    setWeights((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(1, value / 100)),
    }));
  };

  const skillsCat = byId.get("skills");
  const expCat = byId.get("experience");
  const kwCat = byId.get("keywords");
  const eduCat = byId.get("education");

  const candYrs = analysisResult.candidate.experienceYearsEstimate ?? 0;
  const reqYrs = analysisResult.jobSummary.minYearsExperience;
  const missingKw = analysisResult.keywords.missing.slice(0, 5);
  const matchedSkills = analysisResult.skills.matched.slice(0, 5);

  return (
    <div className="glass-panel flex flex-col gap-3 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-2 pb-1">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-brand">
            The Live Weight &amp; Rubric Mixer
          </p>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Weights auto-normalize to 100% live.
          </p>
        </div>

        {isCustom && (
          <button
            type="button"
            onClick={resetWeights}
            aria-label="Reset rubric weights"
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-subtle px-2 py-1 font-mono text-[10px] font-medium text-brand hover:border-brand/50 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {/* 1. Skills Alignment */}
      <div className="glass-subcard space-y-2.5 rounded-xl p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="mixer-skills" className="text-xs font-semibold text-ink">
            Skills Alignment
          </label>
          <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
            <strong className="text-ink">{skillsCat?.rawScore ?? 0}</strong> ·{" "}
            <span className="text-teal-400">{weightedView.weightPercentages.skills}% wt</span> ·{" "}
            <span className="text-emerald-400">
              +{(skillsCat?.weightedScore ?? 0).toFixed(1)}
            </span>
          </span>
        </div>

        <input
          id="mixer-skills"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(weights.skills * 100)}
          onChange={(e) => updateWeight("skills", Number(e.target.value))}
          aria-label="Skills Alignment weight slider"
          className="rubric-slider w-full"
        />

        <div className="flex flex-wrap gap-1">
          {matchedSkills.map((skill) => (
            <span
              key={skill}
              className="rounded-md border border-teal-400/25 bg-teal-400/10 px-1.5 py-0.5 font-mono text-[9.5px] text-teal-600 dark:text-teal-300"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* 2. Relevant Experience (segmented tick-mark slider) */}
      <div className="glass-subcard space-y-2.5 rounded-xl p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="mixer-experience" className="text-xs font-semibold text-ink">
            Relevant Experience
          </label>
          <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
            <strong className="text-ink">{expCat?.rawScore ?? 0}</strong> ·{" "}
            <span className="text-teal-400">{weightedView.weightPercentages.experience}% wt</span> ·{" "}
            <span className="text-emerald-400">
              +{(expCat?.weightedScore ?? 0).toFixed(1)}
            </span>
          </span>
        </div>

        <div className="space-y-1">
          <input
            id="mixer-experience"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(weights.experience * 100)}
            onChange={(e) => updateWeight("experience", Number(e.target.value))}
            aria-label="Relevant Experience weight slider"
            className="rubric-slider w-full"
          />
          <div className="flex justify-between px-0.5" aria-hidden="true">
            {Array.from({ length: 11 }).map((_, i) => (
              <span
                key={i}
                className={
                  i % 5 === 0
                    ? "h-2 w-px bg-ink-secondary/60"
                    : "h-1 w-px bg-hairline-strong"
                }
              />
            ))}
          </div>
        </div>

        <p className="font-mono text-[10px] text-ink-muted tabular-nums">
          Matched: <strong className="text-ink">{candYrs} yrs</strong> vs required:{" "}
          <strong className="text-ink">
            {reqYrs !== null ? `${reqYrs}+ yrs` : "Flexible / Entry"}
          </strong>
        </p>
      </div>

      {/* 3. Keyword Coverage (subtle SVG waveform/signal density curve) */}
      <div className="glass-subcard space-y-2.5 rounded-xl p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="mixer-keywords" className="text-xs font-semibold text-ink">
            Keyword Coverage
          </label>
          <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
            <strong className="text-ink">{kwCat?.rawScore ?? 0}</strong> ·{" "}
            <span className="text-teal-400">{weightedView.weightPercentages.keywords}% wt</span> ·{" "}
            <span className="text-emerald-400">
              +{(kwCat?.weightedScore ?? 0).toFixed(1)}
            </span>
          </span>
        </div>

        <div className="relative pt-3 pb-1">
          <svg
            viewBox="0 0 240 24"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-6 w-full opacity-55"
          >
            <path
              d="M0 19 Q20 18 35 12 T70 15 T105 6 T140 14 T175 8 T210 16 L240 13 L240 24 L0 24 Z"
              fill="url(#signal-wave-fill)"
            />
            <path
              d="M0 19 Q20 18 35 12 T70 15 T105 6 T140 14 T175 8 T210 16 L240 13"
              fill="none"
              stroke="#2dd4bf"
              strokeWidth="1.25"
              strokeOpacity="0.6"
            />
            <defs>
              <linearGradient id="signal-wave-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
          <input
            id="mixer-keywords"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(weights.keywords * 100)}
            onChange={(e) => updateWeight("keywords", Number(e.target.value))}
            aria-label="Keyword Coverage weight slider"
            className="rubric-slider relative z-10 w-full"
          />
        </div>

        {missingKw.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {missingKw.map((kw) => (
              <span
                key={kw}
                className="rounded-md border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[9.5px] text-amber-600 dark:text-amber-300"
              >
                {kw}
              </span>
            ))}
          </div>
        ) : (
          <p className="font-mono text-[10px] text-emerald-400">
            All high-signal keywords present
          </p>
        )}
      </div>

      {/* 4. Education & Quals */}
      <div className="glass-subcard space-y-2.5 rounded-xl p-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="mixer-education" className="text-xs font-semibold text-ink">
            Education &amp; Quals
          </label>
          <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
            <strong className="text-ink">{eduCat?.rawScore ?? 0}</strong> ·{" "}
            <span className="text-teal-400">{weightedView.weightPercentages.education}% wt</span> ·{" "}
            <span className="text-emerald-400">
              +{(eduCat?.weightedScore ?? 0).toFixed(1)}
            </span>
          </span>
        </div>

        <input
          id="mixer-education"
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(weights.education * 100)}
          onChange={(e) => updateWeight("education", Number(e.target.value))}
          aria-label="Education and Qualifications weight slider"
          className="rubric-slider w-full"
        />

        <p className="flex items-start gap-1.5 text-[11px] text-ink-secondary">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="line-clamp-2">{analysisResult.candidate.educationSummary}</span>
        </p>
      </div>
    </div>
  );
}
