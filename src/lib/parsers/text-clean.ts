import { AppError } from "@/lib/errors";
import type { SupportedFileKind } from "@/lib/security/file-validation";
import { stripControlChars } from "@/lib/security/sanitize";
import { countWords } from "@/lib/utils";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

export interface CleanedResumeText {
  text: string;
  wordCount: number;
  charCount: number;
  truncated: boolean;
}

export function cleanExtractedText(
  rawText: string,
  maxChars: number
): CleanedResumeText {
  const normalized = stripControlChars(rawText)
    .replace(/\u00a0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  const truncated = normalized.length > maxChars;
  const text = truncated ? normalized.slice(0, maxChars).trimEnd() : normalized;

  return {
    text,
    wordCount: countWords(text),
    charCount: text.length,
    truncated,
  };
}

export function cleanAndValidateResumeText(
  rawText: string,
  sourceKind: SupportedFileKind | "text"
): CleanedResumeText {
  const cleaned = cleanExtractedText(rawText, INPUT_LIMITS.MAX_RESUME_CHARS);

  if (cleaned.text.length < INPUT_LIMITS.MIN_RESUME_CHARS || cleaned.wordCount < 20) {
    const message =
      sourceKind === "pdf"
        ? "We couldn't extract enough readable text from this PDF (minimum 20 words). Try a sharper copy, enable Gemini OCR, or paste your resume text directly."
        : sourceKind === "docx" || sourceKind === "doc" || sourceKind === "odt"
          ? `This ${sourceKind.toUpperCase()} file appears to contain very little readable text. Make sure the content isn't embedded solely as images, or paste the text directly.`
          : "Please provide more resume content (at least 20 words / 120 characters) so we can run a reliable analysis.";

    throw new AppError({
      code: "EMPTY_DOCUMENT",
      statusCode: 422,
      message,
      detail: `chars=${cleaned.text.length}, words=${cleaned.wordCount}`,
      retryable: false,
    });
  }

  return cleaned;
}
