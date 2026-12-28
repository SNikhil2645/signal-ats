import { extractTextWithGeminiMultimodal } from "@/lib/ai/gemini-ocr";
import { AppError } from "@/lib/errors";
import {
  isImageKind,
  type SupportedFileKind,
} from "@/lib/security/file-validation";
import { INPUT_LIMITS } from "@/lib/validation/schemas";
import { extractTextFromDoc } from "./doc";
import { extractTextFromDocx } from "./docx";
import { extractTextFromOdt } from "./odt";
import { extractTextFromPdf } from "./pdf";
import { extractTextFromPlainOrHtml } from "./plain-text";
import { extractTextFromRtf } from "./rtf";
import {
  cleanAndValidateResumeText,
  cleanExtractedText,
  type CleanedResumeText,
} from "./text-clean";

export type ExtractionMethod =
  | "unpdf"
  | "gemini-ocr"
  | "mammoth"
  | "word-extractor"
  | "jszip-odt"
  | "rtf-strip"
  | "utf8";

export interface ParsedDocumentOutput extends CleanedResumeText {
  method: ExtractionMethod;
  fileType: SupportedFileKind;
}

export async function parseDocumentFile(
  buffer: Uint8Array,
  kind: SupportedFileKind,
  purpose: "resume" | "jd" | "document" = "document"
): Promise<ParsedDocumentOutput> {
  let rawText = "";
  let method: ExtractionMethod = "utf8";

  switch (kind) {
    case "pdf": {
      const pdfRes = await extractTextFromPdf(buffer, purpose);
      rawText = pdfRes.text;
      method = pdfRes.method;
      break;
    }
    case "docx": {
      rawText = await extractTextFromDocx(buffer);
      method = "mammoth";
      break;
    }
    case "doc": {
      rawText = await extractTextFromDoc(buffer);
      method = "word-extractor";
      break;
    }
    case "odt": {
      rawText = await extractTextFromOdt(buffer);
      method = "jszip-odt";
      break;
    }
    case "rtf": {
      rawText = extractTextFromRtf(buffer);
      method = "rtf-strip";
      break;
    }
    case "txt":
    case "md":
    case "csv":
    case "html": {
      rawText = extractTextFromPlainOrHtml(buffer, kind);
      method = "utf8";
      break;
    }
    case "png":
    case "jpg":
    case "webp": {
      if (!isImageKind(kind)) break;
      const mimeMap = {
        png: "image/png",
        jpg: "image/jpeg",
        webp: "image/webp",
      } as const;
      rawText = await extractTextWithGeminiMultimodal({
        buffer,
        mimeType: mimeMap[kind],
        purpose,
      });
      method = "gemini-ocr";
      break;
    }
  }

  const maxChars =
    purpose === "jd" ? INPUT_LIMITS.MAX_JOB_DESCRIPTION_CHARS : INPUT_LIMITS.MAX_RESUME_CHARS;

  const cleaned = cleanExtractedText(rawText, maxChars);

  if (cleaned.text.length === 0) {
    throw new AppError({
      code: "EMPTY_DOCUMENT",
      statusCode: 422,
      message: `No readable text could be extracted from this ${kind.toUpperCase()} file.`,
      detail: `method=${method}`,
      retryable: false,
    });
  }

  return {
    ...cleaned,
    method,
    fileType: kind,
  };
}

/**
 * Backward-compatible wrapper used by POST /api/analyze for uploaded resumes.
 */
export async function parseResumeFile(
  buffer: Uint8Array,
  kind: SupportedFileKind
): Promise<ParsedDocumentOutput> {
  const parsed = await parseDocumentFile(buffer, kind, "resume");
  const validated = cleanAndValidateResumeText(parsed.text, kind);
  return {
    ...parsed,
    ...validated,
  };
}
