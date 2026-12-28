import JSZip from "jszip";
import { AppError } from "@/lib/errors";

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Extracts readable text from OpenDocument Text (.odt) strictly in memory
 * by unzipping content.xml via JSZip.
 */
export async function extractTextFromOdt(buffer: Uint8Array): Promise<string> {
  try {
    const zip = await JSZip.loadAsync(buffer);
    const contentFile = zip.file("content.xml");
    if (!contentFile) {
      throw new AppError({
        code: "UNREADABLE_DOCUMENT",
        statusCode: 422,
        message: "This .odt archive is missing content.xml and does not appear to be a valid OpenDocument file.",
        retryable: false,
      });
    }

    const xml = await contentFile.async("string");
    const withBreaks = xml
      .replace(/<text:line-break\s*\/>/gi, "\n")
      .replace(/<text:tab\s*\/>/gi, "\t")
      .replace(/<text:s(?:\s+text:c="(\d+)")?\s*\/>/gi, (_m, count) =>
        " ".repeat(Math.min(8, Number(count || 1)))
      )
      .replace(/<\/(?:text:p|text:h|text:list-item|table:table-row)>/gi, "\n")
      .replace(/<[^>]+>/g, "");

    return decodeXmlEntities(withBreaks)
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.error("ODT extraction error:", err instanceof Error ? err.stack ?? err.message : err);
    throw new AppError({
      code: "UNREADABLE_DOCUMENT",
      statusCode: 422,
      message:
        "We could not read this .odt file. Please re-save it as .docx or .pdf and try again.",
      detail: err instanceof Error ? err.name : "odt_parse_failed",
      retryable: false,
      cause: err,
    });
  }
}
