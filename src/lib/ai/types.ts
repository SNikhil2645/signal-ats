import type { z } from "zod";

export interface StructuredGenerationOptions<TSchema extends z.ZodType> {
  systemPrompt: string;
  userPrompt: string;
  schema: TSchema;
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface AIProvider {
  readonly name: "ollama" | "gemini";
  readonly model: string;
  generateStructured<TSchema extends z.ZodType>(
    options: StructuredGenerationOptions<TSchema>
  ): Promise<z.infer<TSchema>>;
}
