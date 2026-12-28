import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/errors";

const DEFAULT_MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (under Vercel ~4.5 MB limit)
const DEFAULT_REQUEST_TIMEOUT_MS = 60_000;
const DEFAULT_RATE_LIMIT_MAX = 10;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;

const envSchema = z.object({
  AI_PROVIDER: z.enum(["ollama", "gemini"]).default("ollama"),
  OLLAMA_BASE_URL: z.string().url().default("http://127.0.0.1:11434"),
  OLLAMA_MODEL: z.string().min(1).default("llama3.2:1b"),
  GEMINI_API_KEY: z.string().min(1).optional(),
  GEMINI_MODEL: z.string().min(1).default("gemini-3.5-flash-lite"),
  MAX_FILE_SIZE_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .max(10 * 1024 * 1024)
    .default(DEFAULT_MAX_FILE_SIZE_BYTES),
  REQUEST_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(5_000)
    .max(180_000)
    .default(DEFAULT_REQUEST_TIMEOUT_MS),
  RATE_LIMIT_MAX_REQUESTS: z.coerce
    .number()
    .int()
    .positive()
    .max(1000)
    .default(DEFAULT_RATE_LIMIT_MAX),
  RATE_LIMIT_WINDOW_MS: z.coerce
    .number()
    .int()
    .min(1_000)
    .max(3_600_000)
    .default(DEFAULT_RATE_LIMIT_WINDOW_MS),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse({
    AI_PROVIDER: process.env.AI_PROVIDER || undefined,
    OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL || undefined,
    OLLAMA_MODEL: process.env.OLLAMA_MODEL || undefined,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || undefined,
    GEMINI_MODEL: process.env.GEMINI_MODEL || undefined,
    MAX_FILE_SIZE_BYTES: process.env.MAX_FILE_SIZE_BYTES || undefined,
    REQUEST_TIMEOUT_MS: process.env.REQUEST_TIMEOUT_MS || undefined,
    RATE_LIMIT_MAX_REQUESTS: process.env.RATE_LIMIT_MAX_REQUESTS || undefined,
    RATE_LIMIT_WINDOW_MS: process.env.RATE_LIMIT_WINDOW_MS || undefined,
  });

  if (!parsed.success) {
    console.error("Invalid environment configuration:", parsed.error.flatten());
    throw new AppError({
      code: "INTERNAL_ERROR",
      statusCode: 500,
      message: "Server configuration is invalid. Please check environment variables.",
      retryable: false,
    });
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getPublicRuntimeConfig() {
  const env = getEnv();
  return {
    provider: env.AI_PROVIDER,
    model: env.AI_PROVIDER === "gemini" ? env.GEMINI_MODEL : env.OLLAMA_MODEL,
    maxFileSizeBytes: env.MAX_FILE_SIZE_BYTES,
  };
}
