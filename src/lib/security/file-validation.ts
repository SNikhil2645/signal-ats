import { AppError } from "@/lib/errors";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

export type SupportedFileKind = "pdf" | "docx";

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04 (DOCX/OOXML archive)

const PDF_MIMES = new Set(["application/pdf", "application/x-pdf"]);
const DOCX_MIMES = new Set([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/x-zip-compressed",
]);

function startsWithBytes(buffer: Uint8Array, signature: number[]): boolean {
  if (buffer.byteLength < signature.length) return false;
  return signature.every((byte, idx) => buffer[idx] === byte);
}

export function detectFileKindFromMagicBytes(buffer: Uint8Array): SupportedFileKind | null {
  if (startsWithBytes(buffer, PDF_MAGIC)) return "pdf";
  if (startsWithBytes(buffer, ZIP_MAGIC)) return "docx";
  return null;
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split(".");
  if (parts.length < 2) return "";
  return parts.pop() ?? "";
}

export interface ValidatedFile {
  kind: SupportedFileKind;
  fileName: string;
  sizeBytes: number;
  buffer: Uint8Array;
}

export function validateUploadedResumeFile(
  input: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    buffer: Uint8Array;
  },
  maxSizeBytes: number = INPUT_LIMITS.MAX_FILE_SIZE_BYTES
): ValidatedFile {
  const { fileName, mimeType, sizeBytes, buffer } = input;

  if (!fileName || sizeBytes <= 0 || buffer.byteLength <= 0) {
    throw new AppError({
      code: "INVALID_INPUT",
      statusCode: 400,
      message: "Please upload a non-empty PDF or DOCX resume file.",
      retryable: false,
    });
  }

  if (sizeBytes > maxSizeBytes || buffer.byteLength > maxSizeBytes) {
    const limitMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    throw new AppError({
      code: "FILE_TOO_LARGE",
      statusCode: 413,
      message: `File is too large. Please upload a PDF or DOCX smaller than ${limitMb} MB.`,
      retryable: false,
    });
  }

  const ext = getFileExtension(fileName);
  const normalizedMime = mimeType.toLowerCase().split(";")[0]?.trim() ?? "";

  if (ext !== "pdf" && ext !== "docx") {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: "Unsupported file format. Only .pdf and .docx resumes are accepted.",
      retryable: false,
    });
  }

  // Allow empty/octet-stream MIME only if extension and magic bytes match strictly
  const mimeIsGeneric = !normalizedMime || normalizedMime === "application/octet-stream";
  if (ext === "pdf" && !mimeIsGeneric && !PDF_MIMES.has(normalizedMime)) {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: "The uploaded file's MIME type does not match a valid PDF document.",
      retryable: false,
    });
  }

  if (ext === "docx" && !mimeIsGeneric && !DOCX_MIMES.has(normalizedMime)) {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: "The uploaded file's MIME type does not match a valid DOCX document.",
      retryable: false,
    });
  }

  const detectedKind = detectFileKindFromMagicBytes(buffer);
  if (!detectedKind || detectedKind !== ext) {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: `The uploaded file content does not appear to be a valid ${ext.toUpperCase()} file. Please export or save it properly and try again.`,
      retryable: false,
    });
  }

  return {
    kind: detectedKind,
    fileName: fileName.slice(0, 180),
    sizeBytes: buffer.byteLength,
    buffer,
  };
}
