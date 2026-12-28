import type { ExtractionResult } from "@/lib/validation/schemas";
import type { CategoryScore, MatchBand } from "@/types/analysis";

export const FEEDBACK_SYSTEM_PROMPT = `You are an ethical, senior technical recruiter and resume coach providing TRUTHFUL, evidence-grounded feedback.

STRICT NON-NEGOTIABLE RULES:
1. ZERO FABRICATION: Never advise the candidate to lie, exaggerate, or claim skills, tools, employers, certifications, or numeric metrics that are not present in the extracted resume facts.
2. Every strength must cite specific evidence from the candidate's extracted skills, experience, or projects.
3. Every missing skill/requirement MUST be framed honestly as a gap to learn, build a project around, or acknowledge—never as something to "add to your resume" if they lack it.
4. Every rewriteSuggestion MUST reframe wording that already exists in the candidate's resume (clearer action verbs, outcome focus, natural keyword phrasing from matched/partial terms) without inventing numbers or unverified tools.
5. Do NOT contradict or invent a different overall score—accept the deterministic score computed by the engine.
6. Keep advice crisp, specific, respectful, and actionable. Return strictly valid JSON matching the requested schema.`;

export function buildFeedbackUserPrompt({
  extraction,
  overallScore,
  matchBand,
  categories,
  missingRequiredSkills,
  missingPreferredSkills,
  missingKeywords,
  matchedSkills,
  partialSkills,
}: {
  extraction: ExtractionResult;
  overallScore: number;
  matchBand: MatchBand;
  categories: CategoryScore[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
  missingKeywords: string[];
  matchedSkills: string[];
  partialSkills: string[];
}): string {
  const payload = {
    computedAssessment: {
      overallScore,
      matchBand,
      categoryBreakdown: categories.map((c) => ({
        category: c.label,
        rawScore: c.rawScore,
        weightPercent: Math.round(c.weight * 100),
        rationale: c.rationale,
      })),
      matchedSkills: matchedSkills.slice(0, 20),
      partialSkills: partialSkills.slice(0, 12),
      missingRequiredSkills: missingRequiredSkills.slice(0, 12),
      missingPreferredSkills: missingPreferredSkills.slice(0, 10),
      missingKeywords: missingKeywords.slice(0, 15),
    },
    targetRole: {
      title: extraction.jobDescription.roleTitle,
      seniority: extraction.jobDescription.seniorityLevel,
      minYearsExperience: extraction.jobDescription.minYearsExperience,
      educationRequirement: extraction.jobDescription.educationRequirement,
    },
    candidateEvidence: {
      summary: extraction.resume.summary,
      estimatedYears: extraction.resume.estimatedTotalYearsExperience,
      technicalSkills: extraction.resume.technicalSkills.slice(0, 30),
      experienceHighlights: extraction.resume.experience.slice(0, 4).map((e) => ({
        role: e.role,
        company: e.company,
        highlights: e.highlights.slice(0, 4),
      })),
      projects: extraction.resume.projects.slice(0, 4).map((p) => ({
        name: p.name,
        technologies: p.technologies.slice(0, 8),
        summary: p.summary,
      })),
      education: extraction.resume.education.slice(0, 3),
    },
  };

  return [
    "Generate truthful, grounded resume coaching feedback based strictly on this verified assessment and candidate evidence:",
    "",
    JSON.stringify(payload, null, 2),
    "",
    "Focus rewriteSuggestions on actual candidate experience/project bullets. Label any missing skills strictly inside priorityGaps with honest learning or project advice.",
  ].join("\n");
}
