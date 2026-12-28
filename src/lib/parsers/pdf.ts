import { AppError } from "@/lib/errors";

interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
}

/**
 * Server-safe PDF text extraction using pdfjs-dist legacy build.
 * Avoids browser DOM/worker requirements on Node.js serverless runtimes.
 */
export async function extractTextFromPdf(buffer: Uint8Array): Promise<string> {
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const loadingTask = pdfjs.getDocument({
      data: buffer.slice(),
      useSystemFonts: true,
      disableFontFace: true,
      verbosity: 0,
    });

    const doc = await loadingTask.promise;
    const maxPages = Math.min(doc.numPages, 15);
    const pages: string[] = [];

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = "";

      for (const rawItem of content.items) {
        const item = rawItem as PdfTextItem;
        if (typeof item.str !== "string") continue;
        currentLine += item.str;
        if (item.hasEOL) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = "";
        } else if (item.str.length > 0 && !item.str.endsWith(" ")) {
          currentLine += " ";
        }
      }

      if (currentLine.trim()) lines.push(currentLine.trim());
      if (lines.length > 0) pages.push(lines.join("\n"));
      page.cleanup();
    }

    await loadingTask.destroy();
    return pages.join("\n\n");
  } catch (err) {
    const message = err instanceof Error ? err.message.toLowerCase() : "";
    if (message.includes("password")) {
      throw new AppError({
        code: "UNREADABLE_DOCUMENT",
        statusCode: 422,
        message:
          "This PDF is password-protected. Please remove the password lock or upload an unlocked PDF/DOCX.",
        retryable: false,
        cause: err,
      });
    }

    throw new AppError({
      code: "UNREADABLE_DOCUMENT",
      statusCode: 422,
      message:
        "We couldn't parse this PDF file. It may be corrupted or unsupported. Try re-exporting it as a standard PDF, uploading a DOCX, or pasting the text directly.",
      retryable: false,
      cause: err,
    });
  }
}
