import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { extractJsonString } from "./json-schema";
import type { AIProvider, StructuredGenerationOptions } from "./types";

/**
 * Normalizes Zod v4 JSON Schema (draft-7) into the subset accepted reliably
 * by Gemini's responseJsonSchema validator across all Flash/Pro models:
 * - Converts `type: ["string", "null"]` → `anyOf: [{ type: "string" }, { type: "null" }]`
 * - Drops unsupported meta keys (`$schema`, `default`, `propertyNames`)
 */
export function normalizeSchemaForGemini(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(normalizeSchemaForGemini);
  }
  if (!node || typeof node !== "object") {
    return node;
  }

  const input = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    if (key === "$schema" || key === "default" || key === "propertyNames") {
      continue;
    }

    if (key === "type" && Array.isArray(value)) {
      const variants = value.filter((v): v is string => typeof v === "string");
      if (variants.length > 1) {
        out.anyOf = variants.map((t) => ({ type: t }));
        continue;
      }
      if (variants.length === 1) {
        out.type = variants[0];
        continue;
      }
    }

    out[key] = normalizeSchemaForGemini(value);
  }

  return out;
}

export class GeminiProvider implements AIProvider {
  readonly name = "gemini" as const;
  readonly model: string;
  private readonly client: GoogleGenAI;
  private readonly timeoutMs: number;

  constructor({
    apiKey,
    model,
    timeoutMs,
  }: {
    apiKey: string;
    model: string;
    timeoutMs: number;
  }) {
    this.model = model;
    this.timeoutMs = timeoutMs;
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateStructured<TSchema extends z.ZodType>(
    options: StructuredGenerationOptions<TSchema>
  ): Promise<z.infer<TSchema>> {
    let lastValidationError: string | null = null;
    const geminiSchema = normalizeSchemaForGemini(options.jsonSchema) as Record<string, unknown>;
    let useStrictSchema = true;

    for (let attempt = 0; attempt < 2; attempt++) {
      const repairHint = lastValidationError
        ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION. Return a corrected JSON object strictly matching the schema. Errors:\n${lastValidationError}`
        : "";

      let rawText: string;
      try {
        rawText = await this.callGenerateContent({
          systemPrompt: options.systemPrompt,
          userPrompt: options.userPrompt + repairHint,
          jsonSchema: useStrictSchema ? geminiSchema : undefined,
          temperature: options.temperature ?? 0.1,
          maxOutputTokens: Math.max(options.maxOutputTokens ?? 4096, 8192),
        });
      } catch (err) {
        // If Gemini rejects responseJsonSchema syntax with 400 INVALID_ARGUMENT, retry once with JSON-mode + Zod enforcement
        const detail = err instanceof AppError ? err.detail ?? "" : "";
        if (
          useStrictSchema &&
          attempt === 0 &&
          (detail.includes("INVALID_ARGUMENT") || detail.includes("400"))
        ) {
          useStrictSchema = false;
          continue;
        }
        throw err;
      }

      const jsonText = extractJsonString(rawText);
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(jsonText);
      } catch (parseErr) {
        lastValidationError = `Invalid JSON syntax: ${parseErr instanceof Error ? parseErr.message : "parse error"}`;
        continue;
      }

      const validated = options.schema.safeParse(parsedJson);
      if (validated.success) {
        return validated.data;
      }

      lastValidationError = validated.error.issues
        .slice(0, 8)
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
        .join("; ");
    }

    throw new AppError({
      code: "AI_PROVIDER_ERROR",
      statusCode: 502,
      message: "The AI service returned an unexpected format. Please retry your analysis.",
      detail: lastValidationError ?? "schema_validation_failed",
      retryable: true,
    });
  }

  private async callGenerateContent({
    systemPrompt,
    userPrompt,
    jsonSchema,
    temperature,
    maxOutputTokens,
  }: {
    systemPrompt: string;
    userPrompt: string;
    jsonSchema?: Record<string, unknown>;
    temperature: number;
    maxOutputTokens: number;
  }): Promise<string> {
    let timer: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new AppError({
              code: "AI_TIMEOUT",
              statusCode: 504,
              message: `AI analysis timed out after ${Math.round(this.timeoutMs / 1000)}s. Please try again.`,
              detail: "gemini_timeout",
              retryable: true,
            })
          );
        }, this.timeoutMs);
      });

      const config: Record<string, unknown> = {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        temperature,
        maxOutputTokens,
      };
      if (jsonSchema) {
        config.responseJsonSchema = jsonSchema;
      }

      const generationPromise = this.client.models.generateContent({
        model: this.model,
        contents: userPrompt,
        config,
      });

      const response = await Promise.race([generationPromise, timeoutPromise]);
      const text = response.text;

      if (!text || typeof text !== "string") {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: "Gemini returned an empty response. Please retry.",
          detail: "empty_response",
          retryable: true,
        });
      }

      return text;
    } catch (err) {
      if (err instanceof AppError) throw err;

      // Log technical error server-side WITHOUT logging personal resume text
      const rawMsg = err instanceof Error ? err.message : String(err);
      console.error("Gemini generateContent error:", rawMsg.slice(0, 600));

      const msg = rawMsg.toLowerCase();
      if (msg.includes("429") || msg.includes("quota") || msg.includes("resource_exhausted")) {
        throw new AppError({
          code: "RATE_LIMITED",
          statusCode: 429,
          message:
            "The AI API free-tier quota is temporarily saturated. Please wait a minute and retry, or explore the Sample Demo.",
          detail: "gemini_429",
          retryable: true,
          cause: err,
        });
      }

      if (msg.includes("api key") || msg.includes("401") || msg.includes("403")) {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message:
            "Gemini API authentication failed. Please verify the server GEMINI_API_KEY configuration.",
          detail: "gemini_auth_error",
          retryable: false,
          cause: err,
        });
      }

      if (msg.includes("404") || msg.includes("not_found") || msg.includes("no longer available")) {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: `Configured Gemini model "${this.model}" is unavailable. Update GEMINI_MODEL to gemini-3.5-flash-lite.`,
          detail: "gemini_model_not_found",
          retryable: false,
          cause: err,
        });
      }

      if (msg.includes("invalid_argument") || msg.includes("400")) {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: "Gemini rejected the structured request schema. Please retry.",
          detail: "INVALID_ARGUMENT",
          retryable: true,
          cause: err,
        });
      }

      throw new AppError({
        code: "AI_PROVIDER_ERROR",
        statusCode: 502,
        message: "The AI provider encountered an error while processing your request. Please retry.",
        detail: err instanceof Error ? err.name : "gemini_error",
        retryable: true,
        cause: err,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
