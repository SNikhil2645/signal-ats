import { AppError } from "@/lib/errors";
import { INPUT_LIMITS } from "@/lib/validation/schemas";

export type SupportedFileKind =
  | "pdf"
  | "docx"
  | "doc"
  | "odt"
  | "rtf"
  | "txt"
  | "md"
  | "csv"
  | "html"
  | "png"
  | "jpg"
  | "webp";

export const DOCUMENT_ACCEPT_ATTR =
  ".pdf,.docx,.doc,.odt,.rtf,.txt,.md,.csv,.html,.htm,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,application/vnd.oasis.opendocument.text,application/rtf,text/rtf,text/plain,text/markdown,text/csv,text/html,image/png,image/jpeg,image/webp";

export const SUPPORTED_FORMAT_LABELS = [
  "PDF",
  "DOCX",
  "DOC",
  "ODT",
  "RTF",
  "TXT",
  "MD",
  "PNG",
  "JPG",
  "WEBP",
] as const;

export function isImageKind(kind: SupportedFileKind): kind is "png" | "jpg" | "webp" {
  return kind === "png" || kind === "jpg" || kind === "webp";
}

export function getMimeForKind(kind: SupportedFileKind): string {
  switch (kind) {
    case "pdf":
      return "application/pdf";
    case "docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case "doc":
      return "application/msword";
    case "odt":
      return "application/vnd.oasis.opendocument.text";
    case "rtf":
      return "application/rtf";
    case "txt":
      return "text/plain";
    case "md":
      return "text/markdown";
    case "csv":
      return "text/csv";
    case "html":
      return "text/html";
    case "png":
      return "image/png";
    case "jpg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
  }
}

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04 (DOCX / ODT)
const OLE2_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]; // Legacy .doc binary
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const RIFF_MAGIC = [0x52, 0x49, 0x46, 0x46]; // RIFF (WEBP container)
const WEBP_TAG = [0x57, 0x45, 0x42, 0x50]; // WEBP at offset 8
const RTF_MAGIC = [0x7b, 0x5c, 0x72, 0x74, 0x66]; // {\rtf

const EXTENSION_MAP: Record<string, SupportedFileKind> = {
  pdf: "pdf",
  docx: "docx",
  doc: "doc",
  odt: "odt",
  rtf: "rtf",
  txt: "txt",
  md: "md",
  markdown: "md",
  csv: "csv",
  html: "html",
  htm: "html",
  png: "png",
  jpg: "jpg",
  jpeg: "jpg",
  webp: "webp",
};

const MIME_MAP: Record<string, SupportedFileKind> = {
  "application/pdf": "pdf",
  "application/x-pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/msword": "doc",
  "application/vnd.ms-word": "doc",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/rtf": "rtf",
  "text/rtf": "rtf",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
  "text/html": "html",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};

function startsWithBytes(buffer: Uint8Array, signature: number[], offset = 0): boolean {
  if (buffer.byteLength < offset + signature.length) return false;
  return signature.every((byte, idx) => buffer[offset + idx] === byte);
}

export function detectFileKindFromMagicBytes(
  buffer: Uint8Array
): SupportedFileKind | "zip" | null {
  if (startsWithBytes(buffer, PDF_MAGIC)) return "pdf";
  if (startsWithBytes(buffer, ZIP_MAGIC)) return "zip";
  if (startsWithBytes(buffer, OLE2_MAGIC)) return "doc";
  if (startsWithBytes(buffer, PNG_MAGIC)) return "png";
  if (startsWithBytes(buffer, JPEG_MAGIC)) return "jpg";
  if (startsWithBytes(buffer, RIFF_MAGIC) && startsWithBytes(buffer, WEBP_TAG, 8)) return "webp";
  if (startsWithBytes(buffer, RTF_MAGIC)) return "rtf";
  return null;
}

export function getFileExtension(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split(".");
  if (parts.length < 2) return "";
  return parts.pop() ?? "";
}

function looksLikeText(buffer: Uint8Array): boolean {
  const sampleLen = Math.min(buffer.byteLength, 512);
  let nullBytes = 0;
  for (let i = 0; i < sampleLen; i++) {
    if (buffer[i] === 0x00) nullBytes++;
  }
  return nullBytes === 0;
}

export interface ValidatedFile {
  kind: SupportedFileKind;
  fileName: string;
  mimeType: string;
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

  if (sizeBytes <= 0 || buffer.byteLength <= 0) {
    throw new AppError({
      code: "INVALID_INPUT",
      statusCode: 400,
      message: "The uploaded file is empty. Please choose a valid document or image.",
      retryable: false,
    });
  }

  if (sizeBytes > maxSizeBytes || buffer.byteLength > maxSizeBytes) {
    const limitMb = (maxSizeBytes / (1024 * 1024)).toFixed(0);
    throw new AppError({
      code: "FILE_TOO_LARGE",
      statusCode: 413,
      message: `File is too large (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB). Please upload a file under ${limitMb} MB.`,
      detail: `max_bytes=${maxSizeBytes}`,
      retryable: false,
    });
  }

  const ext = getFileExtension(fileName);
  const normalizedMime = mimeType.toLowerCase().split(";")[0]?.trim() ?? "";
  const extKind = EXTENSION_MAP[ext];
  const mimeKind = MIME_MAP[normalizedMime];
  const resolvedKind = extKind ?? mimeKind;

  if (!resolvedKind) {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message:
        "Unsupported file format. Accepted: PDF, DOCX, DOC, ODT, RTF, TXT, MD, CSV, HTML, PNG, JPG, and WEBP.",
      detail: `ext=${ext || "none"}, mime=${normalizedMime || "none"}`,
      retryable: false,
    });
  }

  const magic = detectFileKindFromMagicBytes(buffer);

  // Strict binary signature verification for binary formats
  if (resolvedKind === "pdf" && magic !== "pdf") {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message:
        "This file has a .pdf extension but does not start with a valid PDF header (%PDF-). Please re-export it or upload the original file.",
      detail: `detected=${magic ?? "unknown"}`,
      retryable: false,
    });
  }

  if ((resolvedKind === "docx" || resolvedKind === "odt") && magic !== "zip") {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: `This file does not appear to be a valid ${resolvedKind.toUpperCase()} archive. Try re-saving it in Word/LibreOffice or exporting as PDF.`,
      detail: `detected=${magic ?? "unknown"}`,
      retryable: false,
    });
  }

  if (resolvedKind === "doc" && magic !== "doc" && magic !== "zip") {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message:
        "This file does not match a legacy Word .doc binary header. Please open it and Save As .docx or .pdf.",
      detail: `detected=${magic ?? "unknown"}`,
      retryable: false,
    });
  }

  if (resolvedKind === "rtf" && magic !== "rtf" && !looksLikeText(buffer)) {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: "This file does not appear to be a valid RTF document.",
      detail: `detected=${magic ?? "binary"}`,
      retryable: false,
    });
  }

  if (
    (resolvedKind === "png" || resolvedKind === "jpg" || resolvedKind === "webp") &&
    magic !== resolvedKind
  ) {
    // Allow minor mismatch only if another valid image magic byte was pasted/renamed
    if (magic === "png" || magic === "jpg" || magic === "webp") {
      return {
        kind: magic,
        fileName: (fileName || `pasted-image.${magic}`).slice(0, 180),
        mimeType: getMimeForKind(magic),
        sizeBytes: buffer.byteLength,
        buffer,
      };
    }
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: `This file does not appear to be a valid ${resolvedKind.toUpperCase()} image.`,
      detail: `detected=${magic ?? "unknown"}`,
      retryable: false,
    });
  }

  if (
    (resolvedKind === "txt" ||
      resolvedKind === "md" ||
      resolvedKind === "csv" ||
      resolvedKind === "html") &&
    !looksLikeText(buffer)
  ) {
    throw new AppError({
      code: "UNSUPPORTED_FILE_TYPE",
      statusCode: 415,
      message: `This .${ext || resolvedKind} file contains binary data and cannot be read as UTF-8 text.`,
      retryable: false,
    });
  }

  // Handle misnamed .docx saved with .doc extension transparently
  const effectiveKind = resolvedKind === "doc" && magic === "zip" ? "docx" : resolvedKind;

  return {
    kind: effectiveKind,
    fileName: (fileName || `upload.${effectiveKind}`).slice(0, 180),
    mimeType: getMimeForKind(effectiveKind),
    sizeBytes: buffer.byteLength,
    buffer,
  };
}
