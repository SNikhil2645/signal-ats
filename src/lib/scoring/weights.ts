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
  education: "Education & Quals",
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
    accentText: "text-emerald-700 dark:text-emerald-300",
    badgeBg:
      "bg-emerald-500/12 text-emerald-700 border-emerald-500/25 dark:bg-emerald-400/12 dark:text-emerald-300 dark:border-emerald-400/30",
    ringColor: "#34d399",
    barColor: "#34d399",
  },
  good: {
    label: "Good Match",
    shortLabel: "Good",
    description: "Solid foundation with a few targeted improvements recommended.",
    accentText: "text-teal-700 dark:text-teal-300",
    badgeBg:
      "bg-teal-500/12 text-teal-700 border-teal-500/25 dark:bg-teal-400/12 dark:text-teal-300 dark:border-teal-400/30",
    ringColor: "#2dd4bf",
    barColor: "#2dd4bf",
  },
  moderate: {
    label: "Moderate Match",
    shortLabel: "Moderate",
    description: "Partial alignment. Notable skill or keyword gaps should be addressed honestly.",
    accentText: "text-amber-700 dark:text-amber-300",
    badgeBg:
      "bg-amber-500/12 text-amber-700 border-amber-500/30 dark:bg-amber-400/12 dark:text-amber-300 dark:border-amber-400/30",
    ringColor: "#fbbf24",
    barColor: "#fbbf24",
  },
  low: {
    label: "Needs Work",
    shortLabel: "Needs Work",
    description: "Significant alignment gaps between this resume and the target role.",
    accentText: "text-rose-700 dark:text-rose-300",
    badgeBg:
      "bg-rose-500/12 text-rose-700 border-rose-500/30 dark:bg-rose-400/12 dark:text-rose-300 dark:border-rose-400/30",
    ringColor: "#fb7185",
    barColor: "#fb7185",
  },
};

/**
 * Largest-remainder integer percentage normalizer so displayed `% wt` values
 * always sum to EXACTLY 100 with zero rounding drift.
 */
export function getNormalizedWeightPercentages(weights: ScoringWeights): Record<CategoryId, number> {
  const keys: CategoryId[] = ["skills", "experience", "keywords", "education"];
  const safeVals = keys.map((k) => Math.max(0, weights[k]));
  const total = safeVals.reduce((a, b) => a + b, 0);

  if (total <= 0) {
    return { skills: 45, experience: 25, keywords: 20, education: 10 };
  }

  const exact = safeVals.map((v) => (v / total) * 100);
  const floored = exact.map((e) => Math.floor(e));
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);

  const ranked = exact
    .map((e, i) => ({ i, frac: e - Math.floor(e) }))
    .sort((a, b) => b.frac - a.frac);

  for (let r = 0; r < ranked.length && remainder > 0; r++) {
    const idx = ranked[r]?.i;
    if (idx !== undefined) {
      floored[idx] = (floored[idx] ?? 0) + 1;
      remainder--;
    }
  }

  return {
    skills: floored[0] ?? 0,
    experience: floored[1] ?? 0,
    keywords: floored[2] ?? 0,
    education: floored[3] ?? 0,
  };
}

export function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const pct = getNormalizedWeightPercentages(weights);
  return {
    skills: pct.skills / 100,
    experience: pct.experience / 100,
    keywords: pct.keywords / 100,
    education: pct.education / 100,
  };
}

export function recalculateWithWeights(
  categories: CategoryScore[],
  weights: ScoringWeights
): {
  overallScore: number;
  exactTotal: number;
  matchBand: MatchBand;
  categories: CategoryScore[];
  weightPercentages: Record<CategoryId, number>;
} {
  const weightPercentages = getNormalizedWeightPercentages(weights);

  const updated = categories.map((cat) => {
    const pct = weightPercentages[cat.id];
    const w = pct / 100;
    const weightedScore = Math.round(cat.rawScore * w * 10) / 10;
    return {
      ...cat,
      weight: w,
      weightedScore,
    };
  });

  // Sum exact 1-decimal contributions so the printed linear equation ALWAYS matches the total
  const exactTotal =
    Math.round(updated.reduce((sum, cat) => sum + cat.weightedScore, 0) * 10) / 10;
  const overallScore = Math.min(100, Math.max(0, Math.round(exactTotal)));

  return {
    overallScore,
    exactTotal,
    matchBand: getMatchBand(overallScore),
    categories: updated,
    weightPercentages,
  };
}
