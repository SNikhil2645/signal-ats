"use client";

import { MATCH_BAND_META } from "@/lib/scoring/weights";
import type { MatchBand } from "@/types/analysis";

interface ScoreGaugeProps {
  score: number;
  matchBand: MatchBand;
  size?: number;
}

export function ScoreGauge({ score, matchBand, size = 168 }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const meta = MATCH_BAND_META[matchBand];

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label={`Overall ATS match score ${clamped} out of 100, ${meta.label}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-hairline)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={meta.ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1), stroke 250ms ease",
          }}
        />
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-4xl font-semibold leading-none tracking-tight text-ink tabular-nums">
          {clamped}
        </span>
        <span className="mt-1 font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          / 100 ATS
        </span>
      </div>
    </div>
  );
}
