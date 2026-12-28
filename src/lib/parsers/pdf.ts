import { extractText } from "unpdf";
import {
  extractTextWithGeminiMultimodal,
  isGeminiOcrAvailable,
} from "@/lib/ai/gemini-ocr";
import { AppError } from "@/lib/errors";

export type PdfExtractionMethod = "unpdf" | "gemini-ocr";

export interface PdfExtractionResult {
  text: string;
  method: PdfExtractionMethod;
}

const MIN_LOCAL_PDF_CHARS = 50;

/**
 * Two-stage serverless-safe PDF extraction pipeline:
 * 1. Fast zero-config in-memory extraction via `unpdf` (no worker/DOMMatrix errors on Vercel).
 * 2. If `unpdf` fails OR returns < 50 chars (scanned/image-based/custom font PDF),
 *    automatically fall back to Gemini multimodal extraction when GEMINI_API_KEY is configured.
 *
 * Logs real stack traces server-side WITHOUT logging personal resume content.
 */
export async function extractTextFromPdf(
  buffer: Uint8Array,
  purpose: "resume" | "jd" | "document" = "document"
): Promise<PdfExtractionResult> {
  let localError: unknown = null;
  let localText = "";

  // Stage 1: Serverless-safe local extraction via unpdf
  try {
    const result = await extractText(buffer.slice(), { mergePages: true });
    localText = result.text.trim();

    if (localText.length >= MIN_LOCAL_PDF_CHARS) {
      return { text: localText, method: "unpdf" };
    }
  } catch (err) {
    localError = err;
    const msg = err instanceof Error ? err.message.toLowerCase() : "";

    // Password-protected PDFs cannot be OCR'd either — surface immediately
    if (msg.includes("password") || msg.includes("encrypted")) {
      console.error("PDF parse failed: password-protected document");
      throw new AppError({
        code: "PASSWORD_PROTECTED_PDF",
        statusCode: 422,
        message:
          "This PDF is password-protected. Please remove the password lock and upload an unlocked PDF.",
        detail: "pdf_encrypted",
        retryable: false,
        cause: err,
      });
    }

    console.error(
      "unpdf local extraction failed (will evaluate Gemini fallback):",
      err instanceof Error ? err.stack ?? err.message : err
    );
  }

  // Stage 2: Automatic Gemini multimodal fallback for scanned/image-only/complex PDFs
  if (isGeminiOcrAvailable()) {
    try {
      const ocrText = await extractTextWithGeminiMultimodal({
        buffer,
        mimeType: "application/pdf",
        purpose,
      });
      return { text: ocrText, method: "gemini-ocr" };
    } catch (ocrErr) {
      if (ocrErr instanceof AppError) throw ocrErr;
      console.error(
        "Gemini PDF OCR fallback failed:",
        ocrErr instanceof Error ? ocrErr.stack ?? ocrErr.message : ocrErr
      );
      throw new AppError({
        code: "UNREADABLE_DOCUMENT",
        statusCode: 422,
        message:
          "Both local PDF extraction and Gemini OCR failed on this PDF. Try saving it as a standard PDF or DOCX, or paste the text directly.",
        detail: ocrErr instanceof Error ? ocrErr.name : "pdf_ocr_failed",
        retryable: true,
        cause: ocrErr,
      });
    }
  }

  // Neither local extraction yielded sufficient text nor Gemini OCR is enabled
  if (localError) {
    const errName = localError instanceof Error ? localError.name : "PdfParseError";
    throw new AppError({
      code: "UNREADABLE_DOCUMENT",
      statusCode: 422,
      message:
        "Local PDF extraction could not read this PDF format, and Gemini OCR fallback is not enabled on this server (requires AI_PROVIDER=gemini with GEMINI_API_KEY). Try uploading a DOCX/TXT or pasting the text directly.",
      detail: errName,
      retryable: false,
      cause: localError,
    });
  }

  throw new AppError({
    code: "OCR_PROVIDER_UNAVAILABLE",
    statusCode: 422,
    message:
      "This PDF appears to be scanned or image-based (fewer than 50 readable characters detected). Configure AI_PROVIDER=gemini and GEMINI_API_KEY to enable automatic OCR, or upload a text-based PDF/DOCX.",
    detail: `extracted_chars=${localText.length}`,
    retryable: false,
  });
}
