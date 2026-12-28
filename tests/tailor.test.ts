import { describe, expect, it } from "vitest";
import { buildPdfFileName } from "@/components/tailor/pdf-export";
import { SAMPLE_SCENARIOS } from "@/lib/sample-data";
import {
  applyTailorSelections,
  computeTailorScoreComparison,
} from "@/lib/scoring/tailor-score";
import {
  getNormalizedWeightPercentages,
  recalculateWithWeights,
} from "@/lib/scoring/weights";
import { tailorResponseSchema } from "@/lib/validation/schemas";

describe("tailoring & zero-drift weight math", () => {
  it("normalizes arbitrary weights to EXACT integer percentages summing to 100", () => {
    const cases = [
      { skills: 0.33, experience: 0.33, keywords: 0.33, education: 0 },
      { skills: 0.45, experience: 0.25, keywords: 0.2, education: 0.1 },
      { skills: 0.7, experience: 0.15, keywords: 0.1, education: 0.05 },
      { skills: 0, experience: 0, keywords: 0, education: 0 },
      { skills: 0.6, experience: 0.1, keywords: 0.1, education: 0.1 },
    ];

    for (const w of cases) {
      const pct = getNormalizedWeightPercentages(w);
      expect(pct.skills + pct.experience + pct.keywords + pct.education).toBe(100);
    }
  });

  it("produces an exact linear formula total matching the sum of displayed contributions", () => {
    const scenario = SAMPLE_SCENARIOS[0]!;
    const view = recalculateWithWeights(scenario.result.categories, {
      skills: 0.4,
      experience: 0.3,
      keywords: 0.2,
      education: 0.1,
    });
    const sumDisplayed =
      Math.round(view.categories.reduce((s, c) => s + c.weightedScore, 0) * 10) / 10;
    expect(view.exactTotal).toBe(sumDisplayed);
  });

  it("validates every sample scenario tailor draft against tailorResponseSchema", () => {
    for (const scenario of SAMPLE_SCENARIOS) {
      const parsed = tailorResponseSchema.safeParse(scenario.sampleTailor);
      expect(parsed.success, `Tailor draft failed for ${scenario.id}`).toBe(true);
    }
  });

  it("only adds missing keywords when explicitly confirmed by the user", () => {
    const scenario = SAMPLE_SCENARIOS[0]!;
    const withoutConfirm = applyTailorSelections({
      baseResume: scenario.extraction.resume,
      changes: [],
      acceptedIds: new Set(),
      editedTextById: {},
      confirmedKeywords: [],
    });
    expect(withoutConfirm.technicalSkills).not.toContain("Redis Caching");

    const withConfirm = applyTailorSelections({
      baseResume: scenario.extraction.resume,
      changes: [],
      acceptedIds: new Set(),
      editedTextById: {},
      confirmedKeywords: ["Redis"],
    });
    expect(withConfirm.technicalSkills).toContain("Redis");

    const comparison = computeTailorScoreComparison({
      originalResume: scenario.extraction.resume,
      tailoredResume: withConfirm,
      requirements: scenario.extraction.jobDescription,
    });
    expect(comparison.tailored.overallScore).toBeGreaterThanOrEqual(
      comparison.original.overallScore
    );
  });

  it("sanitizes exported PDF filenames safely", () => {
    expect(buildPdfFileName("Aarav Mehta", "Full-Stack Software Engineer")).toBe(
      "Aarav_Mehta_Full_Stack_Software_Engineer_Resume.pdf"
    );
    expect(buildPdfFileName(null, null)).toBe("SignalATS_Tailored_Resume.pdf");
  });
});
