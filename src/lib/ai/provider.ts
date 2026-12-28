import "server-only";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { GeminiProvider } from "./gemini";
import { OllamaProvider } from "./ollama";
import type { AIProvider } from "./types";

export function getAIProvider(): AIProvider {
  const env = getEnv();

  if (env.AI_PROVIDER === "gemini") {
    if (!env.GEMINI_API_KEY) {
      throw new AppError({
        code: "AI_PROVIDER_ERROR",
        statusCode: 502,
        message:
          "AI_PROVIDER is set to 'gemini' but GEMINI_API_KEY is missing on the server. Add GEMINI_API_KEY to your environment variables or switch AI_PROVIDER=ollama.",
        retryable: false,
      });
    }

    return new GeminiProvider({
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
      timeoutMs: Math.min(env.REQUEST_TIMEOUT_MS, 45_000),
    });
  }

  return new OllamaProvider({
    baseUrl: env.OLLAMA_BASE_URL,
    model: env.OLLAMA_MODEL,
    timeoutMs: env.REQUEST_TIMEOUT_MS,
  });
}
