import mammoth from "mammoth";
import { AppError } from "@/lib/errors";

/**
 * Pure-JS DOCX text extractor via mammoth.
 * Runs strictly in memory without touching disk.
 */
export async function extractTextFromDocx(buffer: Uint8Array): Promise<string> {
  try {
    const result = await mammoth.extractRawText({
      buffer: Buffer.from(buffer),
    });
    return result.value ?? "";
  } catch (err) {
    throw new AppError({
      code: "UNREADABLE_DOCUMENT",
      statusCode: 422,
      message:
        "We couldn't read this DOCX file. It may be corrupted or saved in an older .doc format. Please re-save as .docx, export as PDF, or paste your resume text.",
      retryable: false,
      cause: err,
    });
  }
}
