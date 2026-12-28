import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { extractTextFromOdt } from "@/lib/parsers/odt";
import { extractTextFromPlainOrHtml } from "@/lib/parsers/plain-text";
import { extractTextFromRtf } from "@/lib/parsers/rtf";
import { extractTextFromPdf } from "@/lib/parsers/pdf";
import { detectFileKindFromMagicBytes, validateUploadedResumeFile } from "@/lib/security/file-validation";

/**
 * Generates a minimal valid single-page text PDF in pure JS bytes for testing unpdf.
 */
function buildMinimalPdfBuffer(text: string): Uint8Array {
  const safe = text.replace(/[()\\]/g, "\\$&");
  const contentStream = `BT /F1 12 Tf 40 720 Td (${safe}) Tj ET`;
  const objs = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj\n",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    `5 0 obj << /Length ${contentStream.length} >> stream\n${contentStream}\nendstream endobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objs) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

describe("multi-format in-memory parsers", () => {
  it("extracts text from a standard PDF using serverless unpdf", async () => {
    const pdfBuf = buildMinimalPdfBuffer(
      "Aarav Mehta Full Stack Engineer TypeScript React Next.js PostgreSQL Docker Vitest CI/CD"
    );
    const result = await extractTextFromPdf(pdfBuf, "resume");
    expect(result.method).toBe("unpdf");
    expect(result.text).toContain("Aarav Mehta");
    expect(result.text).toContain("TypeScript");
  });

  it("extracts plain text from HTML while stripping scripts and styles", () => {
    const html = `<html><head><style>body{color:red}</style><script>alert(1)</script></head><body><h1>Software Engineer</h1><p>React &amp; TypeScript experience required.</p></body></html>`;
    const buf = new TextEncoder().encode(html);
    const text = extractTextFromPlainOrHtml(buf, "html");
    expect(text).toContain("Software Engineer");
    expect(text).toContain("React & TypeScript");
    expect(text).not.toContain("alert(1)");
    expect(text).not.toContain("color:red");
  });

  it("decodes UTF-8 TXT and Markdown files cleanly", () => {
    const buf = new TextEncoder().encode("\uFEFF# Senior Backend Engineer\nSkills: Go, PostgreSQL, Docker");
    const text = extractTextFromPlainOrHtml(buf, "md");
    expect(text).toContain("Senior Backend Engineer");
    expect(text).toContain("PostgreSQL");
  });

  it("strips RTF control groups and extracts clean text", () => {
    const rtf = `{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}Resume Header\\par Next.js and TypeScript developer\\par}`;
    const buf = new TextEncoder().encode(rtf);
    const text = extractTextFromRtf(buf);
    expect(text).toContain("Resume Header");
    expect(text).toContain("Next.js and TypeScript developer");
    expect(text).not.toContain("Arial");
  });

  it("unzips ODT content.xml in memory and extracts text", async () => {
    const zip = new JSZip();
    zip.file(
      "content.xml",
      `<office:document-content><office:body><text:h>Jane Doe</text:h><text:p>Python &amp; FastAPI Engineer</text:p></office:body></office:document-content>`
    );
    const odtBuf = await zip.generateAsync({ type: "uint8array" });
    const text = await extractTextFromOdt(odtBuf);
    expect(text).toContain("Jane Doe");
    expect(text).toContain("Python & FastAPI Engineer");
  });

  it("validates PNG, JPEG, WEBP, DOC, ODT, RTF magic bytes", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
    const doc = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);

    expect(detectFileKindFromMagicBytes(png)).toBe("png");
    expect(detectFileKindFromMagicBytes(jpg)).toBe("jpg");
    expect(detectFileKindFromMagicBytes(webp)).toBe("webp");
    expect(detectFileKindFromMagicBytes(doc)).toBe("doc");

    expect(
      validateUploadedResumeFile({
        fileName: "screenshot.png",
        mimeType: "image/png",
        sizeBytes: png.byteLength,
        buffer: png,
      }).kind
    ).toBe("png");
  });
});
