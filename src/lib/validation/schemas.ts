import { z } from "zod";

export const INPUT_LIMITS = {
  MAX_FILE_SIZE_BYTES: 4 * 1024 * 1024,
  MIN_JOB_DESCRIPTION_CHARS: 80,
  MAX_JOB_DESCRIPTION_CHARS: 15_000,
  MIN_RESUME_CHARS: 120,
  MAX_RESUME_CHARS: 25_000,
  LOW_CONFIDENCE_WORD_THRESHOLD: 150,
} as const;

export const jobDescriptionSchema = z
  .string()
  .trim()
  .min(
    INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS,
    `Job description must be at least ${INPUT_LIMITS.MIN_JOB_DESCRIPTION_CHARS} characters so we can extract meaningful requirements.`
  )
  .max(
    INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS,
    `Job description exceeds the ${INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS.toLocaleString()} character limit.`
  );

export const resumeTextInputSchema = z
  .string()
  .trim()
  .min(
    INPUT_LIMITS.MIN_RESUME_CHARS,
    `Resume text must be at least ${INPUT_LIMITS.MIN_RESUME_CHARS} characters.`
  )
  .max(
    INPUT_LIMITS.MAX_RESUME_CHARS,
    `Resume text exceeds the ${INPUT_LIMITS.MAX_RESUME_CHARS.toLocaleString()} character limit.`
  );

/**
 * LLM Call #1: Structured extraction of both the Job Description and Resume.
 * Kept flat and clean so both Ollama and Gemini enforce strict JSON Schema reliably.
 */
export const extractionResultSchema = z.object({
  jobDescription: z.object({
    roleTitle: z.string().describe("Concise role title from the job description."),
    companyName: z
      .string()
      .nullable()
      .optional()
      .describe("Hiring company name if stated in the JD, otherwise null."),
    seniorityLevel: z
      .enum(["intern", "entry", "mid", "senior", "lead", "unspecified"])
      .describe("Target seniority level stated or strongly implied by the JD."),
    requiredSkills: z
      .array(z.string())
      .describe("Must-have technical skills, tools, languages, and frameworks."),
    preferredSkills: z
      .array(z.string())
      .describe("Nice-to-have or bonus technical skills and tools."),
    softSkills: z
      .array(z.string())
      .describe("Interpersonal, leadership, or collaboration skills listed in the JD."),
    minYearsExperience: z
      .number()
      .nullable()
      .describe("Minimum years of relevant experience required, or null if not specified."),
    educationRequirement: z
      .string()
      .nullable()
      .describe("Required degree level or field, or null if not specified."),
    responsibilities: z
      .array(z.string())
      .describe("Core day-to-day responsibilities (concise phrases, max 8)."),
    keywords: z
      .array(z.string())
      .describe("High-signal domain terms, methodologies, architectures, and tools (max 25)."),
  }),
  resume: z.object({
    candidateName: z
      .string()
      .nullable()
      .optional()
      .describe("Candidate full name from the resume header if present, otherwise null."),
    email: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    location: z.string().nullable().optional(),
    links: z.array(z.string()).optional(),
    summary: z
      .string()
      .describe("Objective 1-2 sentence summary grounded strictly in the resume."),
    technicalSkills: z
      .array(z.string())
      .describe("Technical skills, languages, frameworks, and tools present in the resume."),
    softSkills: z
      .array(z.string())
      .describe("Soft skills explicitly demonstrated or listed in the resume."),
    experience: z.array(
      z.object({
        role: z.string(),
        company: z.string(),
        duration: z.string().nullable().optional(),
        durationMonths: z.number().nullable(),
        highlights: z.array(z.string()),
      })
    ),
    projects: z.array(
      z.object({
        name: z.string(),
        technologies: z.array(z.string()),
        summary: z.string(),
      })
    ),
    education: z.array(
      z.object({
        degree: z.string(),
        field: z.string().nullable(),
        institution: z.string().nullable(),
        year: z.string().nullable().optional(),
      })
    ),
    certifications: z.array(z.string()),
    estimatedTotalYearsExperience: z
      .number()
      .nullable()
      .describe("Best estimate of total relevant work experience in years, or 0 for students/interns."),
    parseConfidenceNote: z
      .string()
      .nullable()
      .describe("Note if any resume sections appear garbled, incomplete, or missing; otherwise null."),
  }),
});

export type ExtractionResult = z.infer<typeof extractionResultSchema>;

/**
 * LLM Call #2: Grounded, truthful feedback anchored to computed score gaps and resume evidence.
 */
export const feedbackResultSchema = z.object({
  strengths: z
    .array(
      z.object({
        title: z.string(),
        evidence: z
          .string()
          .describe("Specific skill, project, or experience from the resume proving this strength."),
      })
    )
    .max(6),
  priorityGaps: z
    .array(
      z.object({
        skillOrRequirement: z.string(),
        severity: z.enum(["high", "medium", "low"]),
        honestNote: z
          .string()
          .describe("Explain the gap honestly without telling the user to fabricate experience."),
        howToAddress: z
          .string()
          .describe("Practical learning path, project idea, or honest reframing if adjacent experience exists."),
      })
    )
    .max(8),
  rewriteSuggestions: z
    .array(
      z.object({
        section: z.string().describe("Resume section such as Experience, Projects, or Summary."),
        currentFraming: z
          .string()
          .describe("Actual or closely paraphrased bullet/phrasing from the resume."),
        suggestedImprovement: z
          .string()
          .describe("Stronger ATS-aligned wording using ONLY truthful facts already present in the resume."),
        rationale: z.string().describe("Why this wording improves clarity and keyword relevance."),
        targetKeywords: z.array(z.string()),
      })
    )
    .max(6),
  truthfulActionPlan: z
    .array(z.string())
    .max(6)
    .describe("Ordered checklist of concrete, truthful improvements the candidate can make today."),
});

export type FeedbackResult = z.infer<typeof feedbackResultSchema>;

/**
 * Deterministic scoring schemas & full API response schema
 */
export const categoryIdSchema = z.enum(["skills", "experience", "keywords", "education"]);
export const matchBandSchema = z.enum(["strong", "good", "moderate", "low"]);
export const confidenceLevelSchema = z.enum(["high", "medium", "low"]);

export const categoryScoreSchema = z.object({
  id: categoryIdSchema,
  label: z.string(),
  rawScore: z.number().min(0).max(100),
  weight: z.number().min(0).max(1),
  weightedScore: z.number().min(0).max(100),
  matchedItems: z.array(z.string()),
  partialItems: z.array(z.string()),
  missingItems: z.array(z.string()),
  rationale: z.string(),
});

export const analysisResultSchema = z.object({
  meta: z.object({
    analyzedAt: z.string(),
    provider: z.enum(["ollama", "gemini", "sample"]),
    model: z.string(),
    processingMs: z.number().nonnegative(),
    fileType: z.enum([
      "pdf",
      "docx",
      "doc",
      "odt",
      "rtf",
      "txt",
      "md",
      "csv",
      "html",
      "png",
      "jpg",
      "webp",
      "text",
    ]),
    fileName: z.string().nullable(),
    wordCount: z.number().int().nonnegative(),
    confidence: confidenceLevelSchema,
    confidenceNote: z.string().nullable(),
  }),
  overallScore: z.number().min(0).max(100),
  matchBand: matchBandSchema,
  categories: z.array(categoryScoreSchema).length(4),
  skills: z.object({
    matched: z.array(z.string()),
    partial: z.array(z.string()),
    missingRequired: z.array(z.string()),
    missingPreferred: z.array(z.string()),
    softMatched: z.array(z.string()),
    softMissing: z.array(z.string()),
  }),
  keywords: z.object({
    matched: z.array(z.string()),
    missing: z.array(z.string()),
    coveragePercent: z.number().min(0).max(100),
  }),
  candidate: z.object({
    summary: z.string(),
    experienceYearsEstimate: z.number().nullable(),
    educationSummary: z.string(),
    relevantHighlights: z.array(z.string()),
    certifications: z.array(z.string()),
    projectCount: z.number().int().nonnegative(),
  }),
  jobSummary: z.object({
    roleTitle: z.string(),
    companyName: z.string().nullable().optional(),
    seniorityLevel: z.enum(["intern", "entry", "mid", "senior", "lead", "unspecified"]),
    minYearsExperience: z.number().nullable(),
    educationRequirement: z.string().nullable(),
    keyResponsibilities: z.array(z.string()),
  }),
  feedback: feedbackResultSchema,
  extraction: extractionResultSchema.optional(),
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;

/**
 * Resume Tailoring Studio schemas (POST /api/tailor)
 */
export const tailorOptionsSchema = z.object({
  integrateKeywords: z.boolean().default(true),
  tailorBullets: z.boolean().default(true),
  singlePage: z.boolean().default(true),
});

export type TailorOptions = z.infer<typeof tailorOptionsSchema>;

export const tailoredResumeSchema = z.object({
  candidateName: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  links: z.array(z.string()).default([]),
  summary: z.string(),
  technicalSkills: z.array(z.string()),
  softSkills: z.array(z.string()).default([]),
  experience: z.array(
    z.object({
      role: z.string(),
      company: z.string(),
      duration: z.string().nullable().optional(),
      durationMonths: z.number().nullable(),
      highlights: z.array(z.string()),
    })
  ),
  projects: z.array(
    z.object({
      name: z.string(),
      technologies: z.array(z.string()),
      summary: z.string(),
    })
  ),
  education: z.array(
    z.object({
      degree: z.string(),
      field: z.string().nullable(),
      institution: z.string().nullable(),
      year: z.string().nullable().optional(),
    })
  ),
  certifications: z.array(z.string()).default([]),
});

export type TailoredResume = z.infer<typeof tailoredResumeSchema>;

export const tailorChangeSchema = z.object({
  id: z.string(),
  section: z.enum(["Summary", "Skills", "Experience", "Projects", "Education"]),
  targetLabel: z.string().describe("Specific role, project, or field being updated."),
  entryIndex: z.number().int().min(0).nullable().optional(),
  bulletIndex: z.number().int().min(0).nullable().optional(),
  original: z.string(),
  suggested: z.string(),
  keywordsAdded: z.array(z.string()),
  reason: z.string(),
});

export type TailorChange = z.infer<typeof tailorChangeSchema>;

export const tailorLlmOutputSchema = z.object({
  tailoredResume: tailoredResumeSchema,
  changes: z.array(tailorChangeSchema).max(16),
  safeToIntegrate: z
    .array(z.string())
    .describe("JD keywords already supported by candidate skills/experience/projects that can be phrased naturally."),
  missingRequiresConfirmation: z
    .array(z.string())
    .describe("Essential JD keywords NOT evidenced in the resume. Must require explicit user confirmation before adding."),
});

export type TailorLlmOutput = z.infer<typeof tailorLlmOutputSchema>;

export const tailorRequestSchema = z.object({
  parsedResume: extractionResultSchema.shape.resume,
  jobDescription: z.string().trim().min(20).max(INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS),
  targetRole: z.string().trim().min(2).max(140),
  extractedRequirements: extractionResultSchema.shape.jobDescription,
  options: tailorOptionsSchema,
});

export type TailorRequest = z.infer<typeof tailorRequestSchema>;

export const tailorResponseSchema = z.object({
  meta: z.object({
    provider: z.enum(["ollama", "gemini", "sample"]),
    model: z.string(),
    processingMs: z.number().nonnegative(),
    generatedAt: z.string(),
  }),
  tailoredResume: tailoredResumeSchema,
  changes: z.array(tailorChangeSchema),
  safeToIntegrate: z.array(z.string()),
  missingRequiresConfirmation: z.array(z.string()),
  originalScore: z.number().min(0).max(100),
  tailoredScore: z.number().min(0).max(100),
  scoreDelta: z.number(),
  originalCategories: z.array(categoryScoreSchema).length(4),
  tailoredCategories: z.array(categoryScoreSchema).length(4),
  matchedKeywordsAfter: z.array(z.string()),
  missingKeywordsAfter: z.array(z.string()),
});

export type TailorResponse = z.infer<typeof tailorResponseSchema>;
