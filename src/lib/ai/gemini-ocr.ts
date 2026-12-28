import "server-only";
import { GoogleGenAI } from "@google/genai";
import { getEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export function isGeminiOcrAvailable(): boolean {
  const env = getEnv();
  return env.AI_PROVIDER === "gemini" && Boolean(env.GEMINI_API_KEY);
}

/**
 * Extracts faithful plain text from a PDF or image buffer using Gemini Vision
 * / multimodal inlineData. Never summarizes, rewrites, or invents text.
 */
export async function extractTextWithGeminiMultimodal({
  buffer,
  mimeType,
  purpose = "document",
}: {
  buffer: Uint8Array;
  mimeType: "application/pdf" | "image/png" | "image/jpeg" | "image/webp";
  purpose?: "resume" | "jd" | "document";
}): Promise<string> {
  const env = getEnv();

  if (env.AI_PROVIDER !== "gemini" || !env.GEMINI_API_KEY) {
    throw new AppError({
      code: "OCR_PROVIDER_UNAVAILABLE",
      statusCode: 422,
      message:
        mimeType === "application/pdf"
          ? "This PDF appears to be scanned or image-based, and Gemini OCR fallback is not configured. Set AI_PROVIDER=gemini and GEMINI_API_KEY, or upload a text-based PDF/DOCX."
          : "Image OCR requires Gemini Vision (AI_PROVIDER=gemini with GEMINI_API_KEY) or a vision-capable model. You can switch to Paste Text as an instant fallback.",
      detail: `provider=${env.AI_PROVIDER}`,
      retryable: false,
    });
  }

  const label =
    purpose === "jd"
      ? "job description"
      : purpose === "resume"
        ? "resume"
        : "document";

  const instruction = [
    `Transcribe ALL readable text verbatim from this ${label}.`,
    "Preserve headings, bullet points, sections, email addresses, skills, dates, and line breaks cleanly as plain text.",
    "STRICT RULES:",
    "- Do NOT summarize, rewrite, interpret, or invent any missing text.",
    "- Do NOT wrap the output in markdown code fences or add commentary.",
    "- Return ONLY the extracted plain text.",
  ].join("\n");

  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const base64Data = Buffer.from(buffer).toString("base64");

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutMs = Math.min(env.REQUEST_TIMEOUT_MS, 45_000);
    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(
          new AppError({
            code: "AI_TIMEOUT",
            statusCode: 504,
            message: `OCR extraction timed out after ${Math.round(timeoutMs / 1000)}s. Try a smaller or clearer file.`,
            retryable: true,
          })
        );
      }, timeoutMs);
    });

    const genPromise = ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: [
        {
          role: "user",
          parts: [
            { text: instruction },
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      config: {
        temperature: 0,
        maxOutputTokens: 8192,
      },
    });

    const response = await Promise.race([genPromise, timeoutPromise]);
    const text = (response.text ?? "").trim();

    if (!text) {
      throw new AppError({
        code: "EMPTY_DOCUMENT",
        statusCode: 422,
        message: `No readable text could be detected in this ${label}. Ensure the image or PDF is sharp and legible.`,
        retryable: false,
      });
    }

    return text;
  } catch (err) {
    if (err instanceof AppError) throw err;

    console.error("Gemini multimodal OCR error:", err instanceof Error ? err.stack ?? err.message : err);
    const msg = err instanceof Error ? err.message.toLowerCase() : "";

    if (msg.includes("429") || msg.includes("quota") || msg.includes("resource_exhausted")) {
      throw new AppError({
        code: "RATE_LIMITED",
        statusCode: 429,
        message: "Gemini free-tier quota is temporarily saturated. Please wait a minute and retry.",
        detail: "gemini_429",
        retryable: true,
        cause: err,
      });
    }

    if (msg.includes("404") || msg.includes("not_found") || msg.includes("no longer available")) {
      throw new AppError({
        code: "AI_PROVIDER_ERROR",
        statusCode: 502,
        message: `Configured Gemini model "${env.GEMINI_MODEL}" is unavailable. Update GEMINI_MODEL in your environment (e.g., gemini-3.5-flash-lite).`,
        detail: "gemini_model_not_found",
        retryable: false,
        cause: err,
      });
    }

    throw new AppError({
      code: "AI_PROVIDER_ERROR",
      statusCode: 502,
      message: "Gemini Vision could not extract text from this file. Please try again or paste text directly.",
      detail: err instanceof Error ? err.name : "ocr_error",
      retryable: true,
      cause: err,
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}
