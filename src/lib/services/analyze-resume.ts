import "server-only";
import { buildJsonSchema } from "@/lib/ai/json-schema";
import { buildExtractionUserPrompt, EXTRACTION_SYSTEM_PROMPT } from "@/lib/ai/prompts/extract";
import { buildFeedbackUserPrompt, FEEDBACK_SYSTEM_PROMPT } from "@/lib/ai/prompts/feedback";
import { getAIProvider } from "@/lib/ai/provider";
import { computeDeterministicScore } from "@/lib/scoring/engine";
import {
  analysisResultSchema,
  extractionResultSchema,
  feedbackResultSchema,
  INPUT_LIMITS,
  type AnalysisResult,
} from "@/lib/validation/schemas";
import type { ConfidenceLevel } from "@/types/analysis";

const EXTRACTION_JSON_SCHEMA = buildJsonSchema(extractionResultSchema);
const FEEDBACK_JSON_SCHEMA = buildJsonSchema(feedbackResultSchema);

export interface AnalyzeResumeInput {
  resumeText: string;
  jobDescription: string;
  fileType: AnalysisResult["meta"]["fileType"];
  fileName: string | null;
  wordCount: number;
  truncated?: boolean;
}

export async function analyzeResumePipeline(
  input: AnalyzeResumeInput
): Promise<AnalysisResult> {
  const startedAt = Date.now();
  const provider = getAIProvider();

  // Stage 1: Structured extraction (LLM Call #1)
  const extraction = await provider.generateStructured({
    schemaName: "ExtractionResult",
    schema: extractionResultSchema,
    jsonSchema: EXTRACTION_JSON_SCHEMA,
    systemPrompt: EXTRACTION_SYSTEM_PROMPT,
    userPrompt: buildExtractionUserPrompt({
      resumeText: input.resumeText,
      jobDescription: input.jobDescription,
    }),
    temperature: 0,
    maxOutputTokens: 4096,
  });

  // Stage 2: Pure TypeScript deterministic ATS scoring
  const score = computeDeterministicScore(extraction, input.resumeText);

  // Stage 3: Evidence-grounded, truthful feedback (LLM Call #2)
  const feedback = await provider.generateStructured({
    schemaName: "FeedbackResult",
    schema: feedbackResultSchema,
    jsonSchema: FEEDBACK_JSON_SCHEMA,
    systemPrompt: FEEDBACK_SYSTEM_PROMPT,
    userPrompt: buildFeedbackUserPrompt({
      extraction,
      overallScore: score.overallScore,
      matchBand: score.matchBand,
      categories: score.categories,
      missingRequiredSkills: score.skills.missingRequired,
      missingPreferredSkills: score.skills.missingPreferred,
      missingKeywords: score.keywords.missing,
      matchedSkills: score.skills.matched,
      partialSkills: score.skills.partial,
    }),
    temperature: 0.2,
    maxOutputTokens: 3072,
  });

  // Compute transparent parse confidence indicator
  let confidence: ConfidenceLevel = "high";
  const notes: string[] = [];

  if (input.wordCount < INPUT_LIMITS.LOW_CONFIDENCE_WORD_THRESHOLD) {
    confidence = "low";
    notes.push(
      `Only ${input.wordCount} words were extracted—results may be less precise than usual.`
    );
  }
  if (input.truncated) {
    confidence = confidence === "high" ? "medium" : confidence;
    notes.push("Resume exceeded the character limit and was truncated before scoring.");
  }
  if (extraction.resume.parseConfidenceNote) {
    confidence = confidence === "high" ? "medium" : confidence;
    notes.push(extraction.resume.parseConfidenceNote);
  }

  const relevantHighlights = [
    ...extraction.resume.experience.slice(0, 3).map(
      (e) => `${e.role} at ${e.company}${e.durationMonths ? ` (${e.durationMonths} mo)` : ""}`
    ),
    ...extraction.resume.projects.slice(0, 2).map((p) => `Project: ${p.name}`),
  ].slice(0, 5);

  const result: AnalysisResult = {
    meta: {
      analyzedAt: new Date().toISOString(),
      provider: provider.name,
      model: provider.model,
      processingMs: Date.now() - startedAt,
      fileType: input.fileType,
      fileName: input.fileName,
      wordCount: input.wordCount,
      confidence,
      confidenceNote: notes.length > 0 ? notes.join(" ") : null,
    },
    overallScore: score.overallScore,
    matchBand: score.matchBand,
    categories: score.categories,
    skills: score.skills,
    keywords: score.keywords,
    candidate: {
      summary: extraction.resume.summary,
      experienceYearsEstimate: extraction.resume.estimatedTotalYearsExperience,
      educationSummary: score.educationSummary,
      relevantHighlights,
      certifications: extraction.resume.certifications,
      projectCount: extraction.resume.projects.length,
    },
    jobSummary: {
      roleTitle: extraction.jobDescription.roleTitle || "Target Role",
      companyName: extraction.jobDescription.companyName ?? null,
      seniorityLevel: extraction.jobDescription.seniorityLevel,
      minYearsExperience: extraction.jobDescription.minYearsExperience,
      educationRequirement: extraction.jobDescription.educationRequirement,
      keyResponsibilities: extraction.jobDescription.responsibilities.slice(0, 8),
    },
    feedback,
    extraction,
  };

  return analysisResultSchema.parse(result);
}
