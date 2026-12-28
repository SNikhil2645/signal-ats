import "server-only";
import { buildJsonSchema } from "@/lib/ai/json-schema";
import { buildTailorUserPrompt, TAILOR_SYSTEM_PROMPT } from "@/lib/ai/prompts/tailor";
import { getAIProvider } from "@/lib/ai/provider";
import { computeTailorScoreComparison } from "@/lib/scoring/tailor-score";
import {
  tailorLlmOutputSchema,
  tailorResponseSchema,
  type TailorRequest,
  type TailorResponse,
} from "@/lib/validation/schemas";

const TAILOR_JSON_SCHEMA = buildJsonSchema(tailorLlmOutputSchema);

export async function tailorResumePipeline(request: TailorRequest): Promise<TailorResponse> {
  const startedAt = Date.now();
  const provider = getAIProvider();

  const llmOutput = await provider.generateStructured({
    schemaName: "TailorLlmOutput",
    schema: tailorLlmOutputSchema,
    jsonSchema: TAILOR_JSON_SCHEMA,
    systemPrompt: TAILOR_SYSTEM_PROMPT,
    userPrompt: buildTailorUserPrompt({
      parsedResume: request.parsedResume,
      jobDescription: request.jobDescription,
      targetRole: request.targetRole,
      extractedRequirements: request.extractedRequirements,
      options: request.options,
    }),
    temperature: 0.15,
    maxOutputTokens: 4096,
  });

  // Always preserve immutable factual fields (name, dates, degrees, certifications)
  const safeTailoredResume = {
    ...llmOutput.tailoredResume,
    candidateName:
      request.parsedResume.candidateName ?? llmOutput.tailoredResume.candidateName ?? null,
    email: request.parsedResume.email ?? llmOutput.tailoredResume.email ?? null,
    phone: request.parsedResume.phone ?? llmOutput.tailoredResume.phone ?? null,
    location: request.parsedResume.location ?? llmOutput.tailoredResume.location ?? null,
    links: request.parsedResume.links ?? llmOutput.tailoredResume.links ?? [],
    education: request.parsedResume.education.map((ed) => ({
      degree: ed.degree,
      field: ed.field,
      institution: ed.institution,
      year: ed.year ?? null,
    })),
    certifications: request.parsedResume.certifications,
  };

  // Re-score deterministically using pure TypeScript engine
  const comparison = computeTailorScoreComparison({
    originalResume: request.parsedResume,
    tailoredResume: safeTailoredResume,
    requirements: request.extractedRequirements,
  });

  const response: TailorResponse = {
    meta: {
      provider: provider.name,
      model: provider.model,
      processingMs: Date.now() - startedAt,
      generatedAt: new Date().toISOString(),
    },
    tailoredResume: safeTailoredResume,
    changes: llmOutput.changes.map((c, idx) => ({
      ...c,
      id: c.id?.trim() || `change-${idx + 1}`,
    })),
    safeToIntegrate: llmOutput.safeToIntegrate,
    missingRequiresConfirmation: llmOutput.missingRequiresConfirmation,
    originalScore: comparison.original.overallScore,
    tailoredScore: comparison.tailored.overallScore,
    scoreDelta: comparison.delta,
    originalCategories: comparison.original.categories,
    tailoredCategories: comparison.tailored.categories,
    matchedKeywordsAfter: comparison.tailored.keywords.matched,
    missingKeywordsAfter: comparison.tailored.keywords.missing,
  };

  return tailorResponseSchema.parse(response);
}
