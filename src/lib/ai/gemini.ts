import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { extractJsonString } from "./json-schema";
import type { AIProvider, StructuredGenerationOptions } from "./types";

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

    for (let attempt = 0; attempt < 2; attempt++) {
      const repairHint = lastValidationError
        ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION. Return a corrected JSON object strictly matching the schema. Errors:\n${lastValidationError}`
        : "";

      const rawText = await this.callGenerateContent({
        systemPrompt: options.systemPrompt,
        userPrompt: options.userPrompt + repairHint,
        jsonSchema: options.jsonSchema,
        temperature: options.temperature ?? 0.1,
        maxOutputTokens: options.maxOutputTokens ?? 4096,
      });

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
    jsonSchema: Record<string, unknown>;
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
              retryable: true,
            })
          );
        }, this.timeoutMs);
      });

      const generationPromise = this.client.models.generateContent({
        model: this.model,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          temperature,
          maxOutputTokens,
        },
      });

      const response = await Promise.race([generationPromise, timeoutPromise]);
      const text = response.text;

      if (!text || typeof text !== "string") {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: "Gemini returned an empty response. Please retry.",
          retryable: true,
        });
      }

      return text;
    } catch (err) {
      if (err instanceof AppError) throw err;

      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (msg.includes("429") || msg.includes("quota") || msg.includes("resource_exhausted")) {
        throw new AppError({
          code: "RATE_LIMITED",
          statusCode: 429,
          message:
            "The AI API free-tier quota is temporarily saturated. Please wait a minute and retry, or explore the Sample Demo.",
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
          retryable: false,
          cause: err,
        });
      }

      throw new AppError({
        code: "AI_PROVIDER_ERROR",
        statusCode: 502,
        message: "The AI provider encountered an error while processing your request. Please retry.",
        retryable: true,
        cause: err,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
