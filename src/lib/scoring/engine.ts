import type { ExtractionResult } from "@/lib/validation/schemas";
import type { CategoryScore, MatchBand, ScoringWeights } from "@/types/analysis";
import {
  computeWordOverlapRatio,
  deduplicateDisplayItems,
  matchItemAgainstPool,
  normalizeToken,
} from "./normalize";
import {
  CATEGORY_LABELS,
  DEFAULT_SCORING_WEIGHTS,
  getMatchBand,
  normalizeWeights,
  SKILLS_SUB_WEIGHTS,
} from "./weights";

export interface DeterministicScoreOutput {
  overallScore: number;
  matchBand: MatchBand;
  categories: CategoryScore[];
  skills: {
    matched: string[];
    partial: string[];
    missingRequired: string[];
    missingPreferred: string[];
    softMatched: string[];
    softMissing: string[];
  };
  keywords: {
    matched: string[];
    missing: string[];
    coveragePercent: number;
  };
  educationSummary: string;
}

function classifyBucket(
  items: string[],
  candidateTokenSet: Set<string>,
  candidateNormalizedText: string,
  candidateRawLower: string
): { exact: string[]; partial: string[]; missing: string[]; score: number | null } {
  const unique = deduplicateDisplayItems(items);
  if (unique.length === 0) {
    return { exact: [], partial: [], missing: [], score: null };
  }

  const exact: string[] = [];
  const partial: string[] = [];
  const missing: string[] = [];

  for (const item of unique) {
    const match = matchItemAgainstPool(
      item,
      candidateTokenSet,
      candidateNormalizedText,
      candidateRawLower
    );
    if (match === "exact") exact.push(item);
    else if (match === "partial") partial.push(item);
    else missing.push(item);
  }

  const credit = exact.length * 1 + partial.length * 0.5;
  const score = Math.round((credit / unique.length) * 100);
  return { exact, partial, missing, score };
}

function scoreEducation(extraction: ExtractionResult): {
  rawScore: number;
  matched: string[];
  partial: string[];
  missing: string[];
  rationale: string;
  summary: string;
} {
  const req = extraction.jobDescription.educationRequirement?.trim() || null;
  const eduList = extraction.resume.education;
  const certs = extraction.resume.certifications;

  const summary =
    eduList.length > 0
      ? eduList
          .map((e) => {
            const parts = [e.degree, e.field ? `in ${e.field}` : null, e.institution ? `— ${e.institution}` : null].filter(Boolean);
            return parts.join(" ");
          })
          .join("; ")
      : certs.length > 0
        ? `No degree listed; certifications: ${certs.join(", ")}`
        : "No formal education listed in resume.";

  if (!req || /\b(none|not required|no degree|any)\b/i.test(req)) {
    return {
      rawScore: 100,
      matched: eduList.map((e) => e.degree),
      partial: [],
      missing: [],
      rationale: "The job description does not state a strict degree requirement; full neutral credit applied.",
      summary,
    };
  }

  if (eduList.length === 0) {
    const hasRelevantCert = certs.length > 0;
    return {
      rawScore: hasRelevantCert ? 40 : 15,
      matched: [],
      partial: hasRelevantCert ? certs.slice(0, 2) : [],
      missing: [req],
      rationale: hasRelevantCert
        ? `JD asks for "${req}". No degree was extracted, though listed certifications provide partial credit.`
        : `JD asks for "${req}", and no matching education entry was found in the resume.`,
      summary,
    };
  }

  const reqLower = req.toLowerCase();
  const eduText = eduList
    .map((e) => `${e.degree} ${e.field ?? ""} ${e.institution ?? ""}`)
    .join(" ")
    .toLowerCase();

  const levelRank = (text: string): number => {
    if (/\b(ph\.?d|doctorate)\b/i.test(text)) return 4;
    if (/\b(master|m\.?s\.?|m\.?tech|m\.?sc|mba|m\.?eng)\b/i.test(text)) return 3;
    if (/\b(bachelor|b\.?s\.?|b\.?tech|b\.?e\.?|b\.?sc|b\.?eng|undergraduate|pursuing)\b/i.test(text)) return 2;
    if (/\b(associate|diploma|bootcamp)\b/i.test(text)) return 1;
    return 0;
  };

  const reqLevel = levelRank(reqLower);
  const candLevel = Math.max(...eduList.map((e) => levelRank(`${e.degree} ${e.field ?? ""}`)), 1);

  const levelMet = reqLevel === 0 || candLevel >= reqLevel;
  const fieldKeywords = ["computer", "software", "data", "engineering", "math", "statistics", "information", "ai", "ml", "analytics", "science"];
  const reqFields = fieldKeywords.filter((k) => reqLower.includes(k));
  const fieldMatched =
    reqFields.length === 0 || reqFields.some((k) => eduText.includes(k));

  if (levelMet && fieldMatched) {
    return {
      rawScore: 100,
      matched: [req],
      partial: [],
      missing: [],
      rationale: `Candidate education aligns with the stated requirement ("${req}").`,
      summary,
    };
  }

  if (levelMet && !fieldMatched) {
    return {
      rawScore: 70,
      matched: [],
      partial: [req],
      missing: [],
      rationale: `Degree level satisfies "${req}", though the academic field differs from the primary field listed.`,
      summary,
    };
  }

  if (!levelMet && fieldMatched) {
    return {
      rawScore: 55,
      matched: [],
      partial: [req],
      missing: [],
      rationale: `Relevant field detected, though degree level appears below "${req}".`,
      summary,
    };
  }

  return {
    rawScore: 30,
    matched: [],
    partial: [],
    missing: [req],
    rationale: `Candidate education does not closely match "${req}".`,
    summary,
  };
}

function scoreExperience(
  extraction: ExtractionResult,
  fullResumeText: string
): {
  rawScore: number;
  matched: string[];
  partial: string[];
  missing: string[];
  rationale: string;
} {
  const { jobDescription: jd, resume } = extraction;
  const minYears = jd.minYearsExperience;
  const isEntryOrIntern =
    jd.seniorityLevel === "intern" ||
    jd.seniorityLevel === "entry" ||
    minYears === null ||
    minYears <= 0;

  const estimatedYears = resume.estimatedTotalYearsExperience ?? 0;

  // Responsibility alignment across experience + projects + full resume text
  const experienceCorpus = [
    ...resume.experience.flatMap((e) => [e.role, ...e.highlights]),
    ...resume.projects.flatMap((p) => [p.name, p.summary, ...p.technologies]),
    fullResumeText,
  ].join(" ");

  const respItems = jd.responsibilities.slice(0, 8);
  const matchedResp: string[] = [];
  const partialResp: string[] = [];
  const missingResp: string[] = [];

  for (const resp of respItems) {
    const ratio = computeWordOverlapRatio([resp], experienceCorpus);
    if (ratio >= 0.55) matchedResp.push(resp);
    else if (ratio >= 0.28) partialResp.push(resp);
    else missingResp.push(resp);
  }

  const respScore =
    respItems.length > 0
      ? Math.round(((matchedResp.length + partialResp.length * 0.5) / respItems.length) * 100)
      : resume.experience.length > 0 || resume.projects.length > 0
        ? 80
        : 35;

  // Years component
  let yearsScore = 100;
  let yearsNote = "";

  if (isEntryOrIntern) {
    // Do NOT penalize interns/new grads for 0 professional years when they have projects
    const hasProjects = resume.projects.length > 0;
    const hasExp = resume.experience.length > 0;
    yearsScore = hasExp || hasProjects ? 90 : 40;
    yearsNote = hasExp || hasProjects
      ? "Entry/intern role (no strict minimum years): project and practical experience credited fairly."
      : "No work experience or project entries detected for this entry-level role.";
  } else if (minYears !== null && minYears > 0) {
    const ratio = estimatedYears / minYears;
    if (ratio >= 1) {
      yearsScore = 100;
      yearsNote = `Estimated ${estimatedYears} yrs meets or exceeds the ${minYears} yr minimum.`;
    } else if (ratio >= 0.65) {
      yearsScore = Math.round(65 + (ratio - 0.65) * 100);
      yearsNote = `Estimated ${estimatedYears} yrs is close to the ${minYears} yr requirement.`;
    } else {
      yearsScore = Math.round(Math.max(15, ratio * 90));
      yearsNote = `Estimated ${estimatedYears} yrs is below the ${minYears} yr requirement.`;
    }
  }

  const combined = Math.round(yearsScore * 0.45 + respScore * 0.55);
  return {
    rawScore: Math.min(100, Math.max(0, combined)),
    matched: matchedResp,
    partial: partialResp,
    missing: missingResp,
    rationale: `${yearsNote} Responsibility overlap contributed ${respScore}/100 (${matchedResp.length} strong, ${partialResp.length} partial of ${respItems.length} responsibilities).`,
  };
}

/**
 * Pure, deterministic TypeScript ATS scoring engine.
 * Zero LLM guesswork: every category score, weight, and match band is
 * mathematically derived and 100% reproducible.
 */
export function computeDeterministicScore(
  extraction: ExtractionResult,
  rawResumeText: string,
  customWeights: ScoringWeights = DEFAULT_SCORING_WEIGHTS
): DeterministicScoreOutput {
  const weights = normalizeWeights(customWeights);

  // Build canonical candidate token pool from structured skills + projects + full text tokens
  const candidateTokenSet = new Set<string>();
  const skillSources = [
    ...extraction.resume.technicalSkills,
    ...extraction.resume.softSkills,
    ...extraction.resume.certifications,
    ...extraction.resume.projects.flatMap((p) => p.technologies),
  ];

  for (const s of skillSources) {
    const token = normalizeToken(s);
    if (token) candidateTokenSet.add(token);
  }

  const candidateRawLower = rawResumeText.toLowerCase();
  const candidateNormalizedText = rawResumeText
    .toLowerCase()
    .replace(/[^a-z0-9+#]/g, "");

  // 1. Skills Alignment (Required 75% / Preferred 25%, dynamically redistributed if one empty)
  const reqBucket = classifyBucket(
    extraction.jobDescription.requiredSkills,
    candidateTokenSet,
    candidateNormalizedText,
    candidateRawLower
  );
  const prefBucket = classifyBucket(
    extraction.jobDescription.preferredSkills,
    candidateTokenSet,
    candidateNormalizedText,
    candidateRawLower
  );
  const softBucket = classifyBucket(
    extraction.jobDescription.softSkills,
    candidateTokenSet,
    candidateNormalizedText,
    candidateRawLower
  );

  let skillsRawScore = 0;
  let skillsRationale = "";

  if (reqBucket.score !== null && prefBucket.score !== null) {
    skillsRawScore = Math.round(
      reqBucket.score * SKILLS_SUB_WEIGHTS.required +
        prefBucket.score * SKILLS_SUB_WEIGHTS.preferred
    );
    skillsRationale = `Required skills (${reqBucket.score}/100 × 75%) + Preferred skills (${prefBucket.score}/100 × 25%). Exact matches earn 1.0 credit, adjacent partial matches earn 0.5.`;
  } else if (reqBucket.score !== null) {
    skillsRawScore = reqBucket.score;
    skillsRationale = `No preferred skills listed; 100% of Skills weight applied to required skills (${reqBucket.score}/100).`;
  } else if (prefBucket.score !== null) {
    skillsRawScore = prefBucket.score;
    skillsRationale = `Evaluated against listed preferred skills (${prefBucket.score}/100).`;
  } else if (softBucket.score !== null) {
    skillsRawScore = softBucket.score;
    skillsRationale = `No hard skills extracted from JD; evaluated against soft skills (${softBucket.score}/100).`;
  } else {
    skillsRawScore = 50;
    skillsRationale = "Insufficient structured skills extracted from the job description; neutral baseline applied.";
  }

  const matchedSkills = deduplicateDisplayItems([...reqBucket.exact, ...prefBucket.exact]);
  const partialSkills = deduplicateDisplayItems([...reqBucket.partial, ...prefBucket.partial]);

  // 2. Experience Alignment
  const expResult = scoreExperience(extraction, rawResumeText);

  // 3. Keyword Coverage (high-signal JD keywords across entire resume)
  const keywordPool = deduplicateDisplayItems([
    ...extraction.jobDescription.keywords,
    ...extraction.jobDescription.requiredSkills.slice(0, 10),
  ]).slice(0, 30);

  const kwBucket = classifyBucket(
    keywordPool,
    candidateTokenSet,
    candidateNormalizedText,
    candidateRawLower
  );
  const keywordsRawScore = kwBucket.score ?? 100;
  const keywordCoveragePercent = keywordsRawScore;
  const kwMatched = deduplicateDisplayItems([...kwBucket.exact, ...kwBucket.partial]);
  const kwRationale =
    keywordPool.length > 0
      ? `Found ${kwBucket.exact.length} exact and ${kwBucket.partial.length} partial matches out of ${keywordPool.length} high-signal job keywords.`
      : "No distinct keywords extracted; neutral full credit applied.";

  // 4. Education & Qualifications
  const eduResult = scoreEducation(extraction);

  const categories: CategoryScore[] = [
    {
      id: "skills",
      label: CATEGORY_LABELS.skills,
      rawScore: skillsRawScore,
      weight: Math.round(weights.skills * 1000) / 1000,
      weightedScore: Math.round(skillsRawScore * weights.skills * 10) / 10,
      matchedItems: matchedSkills,
      partialItems: partialSkills,
      missingItems: deduplicateDisplayItems([...reqBucket.missing, ...prefBucket.missing]),
      rationale: skillsRationale,
    },
    {
      id: "experience",
      label: CATEGORY_LABELS.experience,
      rawScore: expResult.rawScore,
      weight: Math.round(weights.experience * 1000) / 1000,
      weightedScore: Math.round(expResult.rawScore * weights.experience * 10) / 10,
      matchedItems: expResult.matched,
      partialItems: expResult.partial,
      missingItems: expResult.missing,
      rationale: expResult.rationale,
    },
    {
      id: "keywords",
      label: CATEGORY_LABELS.keywords,
      rawScore: keywordsRawScore,
      weight: Math.round(weights.keywords * 1000) / 1000,
      weightedScore: Math.round(keywordsRawScore * weights.keywords * 10) / 10,
      matchedItems: kwMatched,
      partialItems: kwBucket.partial,
      missingItems: kwBucket.missing,
      rationale: kwRationale,
    },
    {
      id: "education",
      label: CATEGORY_LABELS.education,
      rawScore: eduResult.rawScore,
      weight: Math.round(weights.education * 1000) / 1000,
      weightedScore: Math.round(eduResult.rawScore * weights.education * 10) / 10,
      matchedItems: eduResult.matched,
      partialItems: eduResult.partial,
      missingItems: eduResult.missing,
      rationale: eduResult.rationale,
    },
  ];

  const overallScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        skillsRawScore * weights.skills +
          expResult.rawScore * weights.experience +
          keywordsRawScore * weights.keywords +
          eduResult.rawScore * weights.education
      )
    )
  );

  return {
    overallScore,
    matchBand: getMatchBand(overallScore),
    categories,
    skills: {
      matched: matchedSkills,
      partial: partialSkills,
      missingRequired: reqBucket.missing,
      missingPreferred: prefBucket.missing,
      softMatched: softBucket.exact,
      softMissing: [...softBucket.partial, ...softBucket.missing],
    },
    keywords: {
      matched: kwMatched,
      missing: kwBucket.missing,
      coveragePercent: keywordCoveragePercent,
    },
    educationSummary: eduResult.summary,
  };
}
