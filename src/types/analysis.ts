export type {
  AnalysisResult,
  ExtractionResult,
  FeedbackResult,
} from "@/lib/validation/schemas";

export type CategoryId = "skills" | "experience" | "keywords" | "education";
export type MatchBand = "strong" | "good" | "moderate" | "low";
export type ConfidenceLevel = "high" | "medium" | "low";

export interface CategoryScore {
  id: CategoryId;
  label: string;
  rawScore: number;
  weight: number;
  weightedScore: number;
  matchedItems: string[];
  partialItems: string[];
  missingItems: string[];
  rationale: string;
}

export interface ScoringWeights {
  skills: number;
  experience: number;
  keywords: number;
  education: number;
}

export interface HealthResponse {
  status: "ok";
  provider: "ollama" | "gemini";
  model: string;
  maxFileSizeBytes: number;
}
