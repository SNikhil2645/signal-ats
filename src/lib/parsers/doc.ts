import WordExtractor from "word-extractor";
import { AppError } from "@/lib/errors";

/**
 * Pure-JS legacy Word (.doc OLE2 binary) text extractor running strictly in memory.
 */
export async function extractTextFromDoc(buffer: Uint8Array): Promise<string> {
  try {
    const extractor = new WordExtractor();
    const doc = await extractor.extract(Buffer.from(buffer));
    const parts = [doc.getHeaders(), doc.getBody(), doc.getTextboxes(), doc.getFootnotes()]
      .map((s) => (typeof s === "string" ? s.trim() : ""))
      .filter(Boolean);
    return parts.join("\n\n");
  } catch (err) {
    console.error("DOC extraction error:", err instanceof Error ? err.stack ?? err.message : err);
    throw new AppError({
      code: "UNREADABLE_DOCUMENT",
      statusCode: 422,
      message:
        "This legacy .doc file could not be parsed. Please open it in Word/LibreOffice and choose Save As .docx or .pdf.",
      detail: err instanceof Error ? err.name : "doc_parse_failed",
      retryable: false,
      cause: err,
    });
  }
}
