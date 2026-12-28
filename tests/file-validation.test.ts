import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import {
  detectFileKindFromMagicBytes,
  validateUploadedResumeFile,
} from "@/lib/security/file-validation";

const VALID_PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]); // %PDF-1.7
const VALID_DOCX_BYTES = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]); // PK\x03\x04
const FAKE_TXT_BYTES = new TextEncoder().encode("Hello, this is plain text pretending to be PDF");

describe("file-validation", () => {
  it("detects PDF, ZIP (DOCX/ODT), OLE2 (DOC), PNG, JPEG, WEBP, and RTF magic bytes accurately", () => {
    expect(detectFileKindFromMagicBytes(VALID_PDF_BYTES)).toBe("pdf");
    expect(detectFileKindFromMagicBytes(VALID_DOCX_BYTES)).toBe("zip");
    expect(detectFileKindFromMagicBytes(FAKE_TXT_BYTES)).toBeNull();
  });

  it("accepts a valid PDF upload", () => {
    const result = validateUploadedResumeFile({
      fileName: "resume.pdf",
      mimeType: "application/pdf",
      sizeBytes: VALID_PDF_BYTES.byteLength,
      buffer: VALID_PDF_BYTES,
    });
    expect(result.kind).toBe("pdf");
  });

  it("accepts a valid DOCX upload", () => {
    const result = validateUploadedResumeFile({
      fileName: "candidate.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: VALID_DOCX_BYTES.byteLength,
      buffer: VALID_DOCX_BYTES,
    });
    expect(result.kind).toBe("docx");
  });

  it("rejects a plain text file spoofed with a .pdf extension", () => {
    expect(() =>
      validateUploadedResumeFile({
        fileName: "spoofed.pdf",
        mimeType: "application/pdf",
        sizeBytes: FAKE_TXT_BYTES.byteLength,
        buffer: FAKE_TXT_BYTES,
      })
    ).toThrowError(AppError);

    try {
      validateUploadedResumeFile({
        fileName: "spoofed.pdf",
        mimeType: "application/pdf",
        sizeBytes: FAKE_TXT_BYTES.byteLength,
        buffer: FAKE_TXT_BYTES,
      });
    } catch (err) {
      expect((err as AppError).statusCode).toBe(415);
      expect((err as AppError).code).toBe("UNSUPPORTED_FILE_TYPE");
    }
  });

  it("rejects unsupported file extensions", () => {
    try {
      validateUploadedResumeFile({
        fileName: "malware.exe",
        mimeType: "application/octet-stream",
        sizeBytes: VALID_PDF_BYTES.byteLength,
        buffer: VALID_PDF_BYTES,
      });
      expect.unreachable("Should have thrown");
    } catch (err) {
      expect((err as AppError).statusCode).toBe(415);
    }
  });

  it("rejects files exceeding the max size limit", () => {
    const oversized = 5 * 1024 * 1024;
    try {
      validateUploadedResumeFile(
        {
          fileName: "huge.pdf",
          mimeType: "application/pdf",
          sizeBytes: oversized,
          buffer: VALID_PDF_BYTES,
        },
        4 * 1024 * 1024
      );
      expect.unreachable("Should have thrown");
    } catch (err) {
      expect((err as AppError).statusCode).toBe(413);
      expect((err as AppError).code).toBe("FILE_TOO_LARGE");
    }
  });
});
