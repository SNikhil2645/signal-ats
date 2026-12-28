import type { CategoryId, CategoryScore, MatchBand, ScoringWeights } from "@/types/analysis";

/**
 * Single source of truth for deterministic ATS rubric weights.
 * Must sum to 1.0 (100%).
 */
export const DEFAULT_SCORING_WEIGHTS: Readonly<ScoringWeights> = {
  skills: 0.45,
  experience: 0.25,
  keywords: 0.2,
  education: 0.1,
} as const;

export const SKILLS_SUB_WEIGHTS = {
  required: 0.75,
  preferred: 0.25,
} as const;

export const CATEGORY_LABELS: Readonly<Record<CategoryId, string>> = {
  skills: "Skills Alignment",
  experience: "Relevant Experience",
  keywords: "Keyword Coverage",
  education: "Education & Qualifications",
} as const;

export function getMatchBand(score: number): MatchBand {
  if (score >= 80) return "strong";
  if (score >= 60) return "good";
  if (score >= 40) return "moderate";
  return "low";
}

export const MATCH_BAND_META: Record<
  MatchBand,
  {
    label: string;
    shortLabel: string;
    description: string;
    accentText: string;
    badgeBg: string;
    ringColor: string;
    barColor: string;
  }
> = {
  strong: {
    label: "Strong Match",
    shortLabel: "Strong",
    description: "Strong alignment across core requirements, experience, and terminology.",
    accentText: "text-emerald-700 dark:text-emerald-400",
    badgeBg:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/10 dark:text-emerald-300 dark:border-emerald-400/25",
    ringColor: "#10b981",
    barColor: "#10b981",
  },
  good: {
    label: "Good Match",
    shortLabel: "Good",
    description: "Solid foundation with a few targeted improvements recommended.",
    accentText: "text-teal-700 dark:text-teal-400",
    badgeBg:
      "bg-teal-500/10 text-teal-700 border-teal-500/25 dark:bg-teal-400/10 dark:text-teal-300 dark:border-teal-400/25",
    ringColor: "#0d9488",
    barColor: "#0d9488",
  },
  moderate: {
    label: "Moderate Match",
    shortLabel: "Moderate",
    description: "Partial alignment. Notable skill or keyword gaps should be addressed honestly.",
    accentText: "text-amber-700 dark:text-amber-400",
    badgeBg:
      "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:bg-amber-400/10 dark:text-amber-300 dark:border-amber-400/25",
    ringColor: "#d97706",
    barColor: "#d97706",
  },
  low: {
    label: "Low Match",
    shortLabel: "Low",
    description: "Significant alignment gaps between this resume and the target role.",
    accentText: "text-rose-700 dark:text-rose-400",
    badgeBg:
      "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-400/10 dark:text-rose-300 dark:border-rose-400/25",
    ringColor: "#e11d48",
    barColor: "#e11d48",
  },
};

/**
 * Pure helper used by both the server scoring engine and the interactive
 * client-side "What-If Rubric" sliders to guarantee identical math.
 */
export function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const safe = {
    skills: Math.max(0, weights.skills),
    experience: Math.max(0, weights.experience),
    keywords: Math.max(0, weights.keywords),
    education: Math.max(0, weights.education),
  };
  const total = safe.skills + safe.experience + safe.keywords + safe.education;
  if (total <= 0) {
    return { ...DEFAULT_SCORING_WEIGHTS };
  }
  return {
    skills: safe.skills / total,
    experience: safe.experience / total,
    keywords: safe.keywords / total,
    education: safe.education / total,
  };
}

export function recalculateWithWeights(
  categories: CategoryScore[],
  weights: ScoringWeights
): { overallScore: number; matchBand: MatchBand; categories: CategoryScore[] } {
  const normalized = normalizeWeights(weights);
  const updated = categories.map((cat) => {
    const w = normalized[cat.id];
    const weightedScore = Math.round(cat.rawScore * w * 10) / 10;
    return {
      ...cat,
      weight: Math.round(w * 1000) / 1000,
      weightedScore,
    };
  });

  const overallScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(updated.reduce((sum, cat) => sum + cat.rawScore * normalized[cat.id], 0))
    )
  );

  return {
    overallScore,
    matchBand: getMatchBand(overallScore),
    categories: updated,
  };
}
