import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { extractJsonString } from "./json-schema";
import type { AIProvider, StructuredGenerationOptions } from "./types";

interface OllamaChatResponse {
  message?: {
    content?: string;
  };
  error?: string;
}

export class OllamaProvider implements AIProvider {
  readonly name = "ollama" as const;
  readonly model: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor({
    baseUrl,
    model,
    timeoutMs,
  }: {
    baseUrl: string;
    model: string;
    timeoutMs: number;
  }) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  async generateStructured<TSchema extends z.ZodType>(
    options: StructuredGenerationOptions<TSchema>
  ): Promise<z.infer<TSchema>> {
    let lastValidationError: string | null = null;

    // Max 2 attempts (1 initial + 1 bounded repair retry)
    for (let attempt = 0; attempt < 2; attempt++) {
      const repairHint = lastValidationError
        ? `\n\nPREVIOUS OUTPUT FAILED VALIDATION. Return a corrected JSON object matching the schema strictly. Validation error:\n${lastValidationError}`
        : "";

      const rawText = await this.callChatApi({
        systemPrompt: options.systemPrompt,
        userPrompt: options.userPrompt + repairHint,
        jsonSchema: options.jsonSchema,
        temperature: options.temperature ?? 0,
        signal: options.signal,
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
      message: `Local AI model (${this.model}) returned an invalid response structure. Try a larger instruction-tuned model (e.g., llama3.1:8b or qwen2.5:7b) or retry.`,
      retryable: true,
    });
  }

  private async callChatApi({
    systemPrompt,
    userPrompt,
    jsonSchema,
    temperature,
    signal,
  }: {
    systemPrompt: string;
    userPrompt: string;
    jsonSchema: Record<string, unknown>;
    temperature: number;
    signal?: AbortSignal;
  }): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    const onExternalAbort = () => controller.abort();
    signal?.addEventListener("abort", onExternalAbort, { once: true });

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.model,
          stream: false,
          format: jsonSchema,
          options: {
            temperature,
            num_ctx: 8192,
          },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as OllamaChatResponse | null;
        if (response.status === 404 || body?.error?.toLowerCase().includes("not found")) {
          throw new AppError({
            code: "AI_PROVIDER_ERROR",
            statusCode: 502,
            message: `Ollama model "${this.model}" is not installed locally. Run "ollama pull ${this.model}" or update OLLAMA_MODEL in .env.local.`,
            retryable: false,
          });
        }
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: `Ollama returned HTTP ${response.status}. Check that Ollama is healthy and try again.`,
          retryable: true,
        });
      }

      const data = (await response.json()) as OllamaChatResponse;
      const content = data.message?.content;
      if (!content || typeof content !== "string") {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: "Ollama returned an empty response.",
          retryable: true,
        });
      }

      return content;
    } catch (err) {
      if (err instanceof AppError) throw err;

      if (err instanceof Error && err.name === "AbortError") {
        throw new AppError({
          code: "AI_TIMEOUT",
          statusCode: 504,
          message: `Local AI analysis timed out after ${Math.round(this.timeoutMs / 1000)}s. Ensure Ollama has finished loading the model or try a smaller resume/JD.`,
          retryable: true,
          cause: err,
        });
      }

      const message = err instanceof Error ? err.message.toLowerCase() : "";
      if (message.includes("fetch failed") || message.includes("econnrefused")) {
        throw new AppError({
          code: "AI_PROVIDER_ERROR",
          statusCode: 502,
          message: `Could not connect to Ollama at ${this.baseUrl}. Make sure Ollama is running locally ("ollama serve") or switch AI_PROVIDER=gemini.`,
          retryable: true,
          cause: err,
        });
      }

      throw new AppError({
        code: "AI_PROVIDER_ERROR",
        statusCode: 502,
        message: "Failed to communicate with the local Ollama server.",
        retryable: true,
        cause: err,
      });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onExternalAbort);
    }
  }
}
