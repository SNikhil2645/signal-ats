import type {
  ExtractionResult,
  TailorChange,
  TailoredResume,
} from "@/lib/validation/schemas";
import type { ScoringWeights } from "@/types/analysis";
import { computeDeterministicScore, type DeterministicScoreOutput } from "./engine";
import { DEFAULT_SCORING_WEIGHTS } from "./weights";

/**
 * Flattens a structured resume back into searchable plain text so the pure
 * TypeScript scoring engine evaluates keyword & responsibility coverage honestly.
 */
export function flattenResumeText(resume: TailoredResume | ExtractionResult["resume"]): string {
  const parts: string[] = [
    resume.summary,
    resume.technicalSkills.join(", "),
    (resume.softSkills ?? []).join(", "),
    ...resume.experience.flatMap((e) => [e.role, e.company, ...e.highlights]),
    ...resume.projects.flatMap((p) => [p.name, p.technologies.join(", "), p.summary]),
    ...resume.education.flatMap((ed) => [ed.degree, ed.field ?? "", ed.institution ?? ""]),
    (resume.certifications ?? []).join(", "),
  ];
  return parts.filter(Boolean).join("\n");
}

/**
 * Converts a TailoredResume draft + user-accepted diffs + explicitly confirmed
 * keywords into the active resume object used for both scoring and PDF export.
 */
export function applyTailorSelections({
  baseResume,
  changes,
  acceptedIds,
  editedTextById,
  confirmedKeywords,
}: {
  baseResume: ExtractionResult["resume"];
  changes: TailorChange[];
  acceptedIds: Set<string>;
  editedTextById: Record<string, string>;
  confirmedKeywords: string[];
}): TailoredResume {
  const next: TailoredResume = {
    candidateName: baseResume.candidateName ?? null,
    email: baseResume.email ?? null,
    phone: baseResume.phone ?? null,
    location: baseResume.location ?? null,
    links: [...(baseResume.links ?? [])],
    summary: baseResume.summary,
    technicalSkills: [...baseResume.technicalSkills],
    softSkills: [...(baseResume.softSkills ?? [])],
    experience: baseResume.experience.map((e) => ({
      role: e.role,
      company: e.company,
      duration: e.duration ?? (e.durationMonths ? `${e.durationMonths} months` : null),
      durationMonths: e.durationMonths,
      highlights: [...e.highlights],
    })),
    projects: baseResume.projects.map((p) => ({
      name: p.name,
      technologies: [...p.technologies],
      summary: p.summary,
    })),
    education: baseResume.education.map((ed) => ({
      degree: ed.degree,
      field: ed.field,
      institution: ed.institution,
      year: ed.year ?? null,
    })),
    certifications: [...(baseResume.certifications ?? [])],
  };

  for (const change of changes) {
    if (!acceptedIds.has(change.id)) continue;
    const text = (editedTextById[change.id] ?? change.suggested).trim();
    if (!text) continue;

    if (change.section === "Summary") {
      next.summary = text;
    } else if (change.section === "Skills") {
      const parsed = text
        .split(/[,•|]\s*/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parsed.length > 0) {
        const seen = new Set(next.technicalSkills.map((s) => s.toLowerCase()));
        for (const skill of parsed) {
          if (!seen.has(skill.toLowerCase())) {
            next.technicalSkills.push(skill);
            seen.add(skill.toLowerCase());
          }
        }
      }
    } else if (change.section === "Experience") {
      const expIdx = change.entryIndex ?? 0;
      const exp = next.experience[expIdx];
      if (exp) {
        const bIdx = change.bulletIndex ?? exp.highlights.findIndex((h) => h === change.original);
        if (bIdx >= 0 && bIdx < exp.highlights.length) {
          exp.highlights[bIdx] = text;
        }
      }
    } else if (change.section === "Projects") {
      const projIdx = change.entryIndex ?? 0;
      const proj = next.projects[projIdx];
      if (proj) {
        proj.summary = text;
      }
    }
  }

  // Only add missing keywords that the user EXPLICITLY checked as genuinely possessed
  if (confirmedKeywords.length > 0) {
    const seen = new Set(next.technicalSkills.map((s) => s.toLowerCase()));
    for (const kw of confirmedKeywords) {
      const clean = kw.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        next.technicalSkills.push(clean);
        seen.add(clean.toLowerCase());
      }
    }
  }

  return next;
}

/**
 * Pure TypeScript delta computation between original and tailored resume drafts.
 * Shared across server (POST /api/tailor) and client (live diff preview & weight sliders).
 */
export function computeTailorScoreComparison({
  originalResume,
  tailoredResume,
  requirements,
  weights = DEFAULT_SCORING_WEIGHTS,
}: {
  originalResume: ExtractionResult["resume"];
  tailoredResume: TailoredResume;
  requirements: ExtractionResult["jobDescription"];
  weights?: ScoringWeights;
}): {
  original: DeterministicScoreOutput;
  tailored: DeterministicScoreOutput;
  delta: number;
} {
  const originalExtraction: ExtractionResult = {
    jobDescription: requirements,
    resume: originalResume,
  };

  const tailoredExtraction: ExtractionResult = {
    jobDescription: requirements,
    resume: {
      ...originalResume,
      summary: tailoredResume.summary,
      technicalSkills: tailoredResume.technicalSkills,
      softSkills: tailoredResume.softSkills,
      experience: tailoredResume.experience.map((e) => ({
        role: e.role,
        company: e.company,
        duration: e.duration ?? null,
        durationMonths: e.durationMonths,
        highlights: e.highlights,
      })),
      projects: tailoredResume.projects,
      education: tailoredResume.education,
      certifications: tailoredResume.certifications,
    },
  };

  const original = computeDeterministicScore(
    originalExtraction,
    flattenResumeText(originalResume),
    weights
  );
  const tailored = computeDeterministicScore(
    tailoredExtraction,
    flattenResumeText(tailoredResume),
    weights
  );

  const origExact = original.categories.reduce((s, c) => s + c.weightedScore, 0);
  const tailExact = tailored.categories.reduce((s, c) => s + c.weightedScore, 0);
  const delta = Math.round((tailExact - origExact) * 10) / 10;

  return { original, tailored, delta };
}
