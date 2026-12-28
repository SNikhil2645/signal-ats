import { AppError } from "@/lib/errors";
import { stripControlChars } from "@/lib/security/sanitize";
import { countWords } from "@/lib/utils";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

export interface CleanedResumeText {
  text: string;
  wordCount: number;
  truncated: boolean;
}

export function cleanAndValidateResumeText(
  rawText: string,
  sourceKind: "pdf" | "docx" | "text"
): CleanedResumeText {
  const normalized = stripControlChars(rawText)
    .replace(/\u00a0/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  const wordCount = countWords(normalized);

  if (normalized.length < INPUT_LIMITS.MIN_RESUME_CHARS || wordCount < 20) {
    const message =
      sourceKind === "pdf"
        ? "We couldn't extract enough readable text from this PDF. It may be scanned, image-based, or formatted as vector outlines. Try uploading a text-based PDF, a DOCX file, or paste your resume text directly."
        : sourceKind === "docx"
          ? "This DOCX file appears to contain very little readable text. Please ensure your resume content isn't embedded solely as images, or paste the text directly."
          : "Please provide more resume content (at least 20 words / 120 characters) so we can run a reliable analysis.";

    throw new AppError({
      code: "UNREADABLE_DOCUMENT",
      statusCode: 422,
      message,
      retryable: false,
    });
  }

  const truncated = normalized.length > INPUT_LIMITS.MAX_RESUME_CHARS;
  const text = truncated ? normalized.slice(0, INPUT_LIMITS.MAX_RESUME_CHARS).trimEnd() : normalized;

  return {
    text,
    wordCount: countWords(text),
    truncated,
  };
}
