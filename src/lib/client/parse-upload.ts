"use client";

import { INPUT_LIMITS } from "@/lib/validation/schemas";

export const CLIENT_ACCEPT_ATTR =
  ".pdf,.docx,.doc,.odt,.rtf,.txt,.md,.csv,.html,.htm,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,application/vnd.oasis.opendocument.text,application/rtf,text/rtf,text/plain,text/markdown,text/csv,text/html,image/png,image/jpeg,image/webp";

export const ACCEPTED_EXT_LIST = [
  ".pdf",
  ".docx",
  ".doc",
  ".odt",
  ".rtf",
  ".txt",
  ".md",
  ".csv",
  ".html",
  ".htm",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
] as const;

export const FORMAT_BADGE_LABELS = [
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

export function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  const lower = file.name.toLowerCase();
  return [".png", ".jpg", ".jpeg", ".webp"].some((ext) => lower.endsWith(ext));
}

export function isAcceptedFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  if (ACCEPTED_EXT_LIST.some((ext) => lower.endsWith(ext))) return true;
  if (isImageFile(file)) return true;
  return false;
}

/**
 * Compresses large phone photos / high-DPI screenshots purely in the browser
 * via HTML Canvas (max width 1800px, quality ~0.85) so uploads stay safely
 * under Vercel's ~4.5 MB serverless body limit.
 */
export async function compressImageIfNeeded(file: File): Promise<File> {
  if (!isImageFile(file)) return file;
  // Already compact PNG/JPEG/WEBP under 1.2 MB — keep untouched for maximum OCR crispness
  if (file.size <= 1.2 * 1024 * 1024) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image for compression."));
      el.src = objectUrl;
    });

    const maxWidth = 1800;
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85)
    );
    if (!blob || blob.size >= file.size) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "screenshot";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface ParsedDocumentResponse {
  text: string;
  wordCount: number;
  charCount: number;
  truncated: boolean;
  fileType: string;
  fileName: string;
  method: string;
  elapsedMs: number;
}

export async function uploadAndParseDocument(
  rawFile: File,
  purpose: "resume" | "jd"
): Promise<ParsedDocumentResponse> {
  if (!isAcceptedFile(rawFile)) {
    throw new Error(
      "Unsupported format. Accepted: PDF, DOCX, DOC, ODT, RTF, TXT, MD, CSV, HTML, PNG, JPG, and WEBP."
    );
  }

  const file = isImageFile(rawFile) ? await compressImageIfNeeded(rawFile) : rawFile;

  if (file.size === 0) {
    throw new Error("That file appears to be empty. Please choose another file.");
  }

  if (file.size > INPUT_LIMITS.MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File exceeds the 4 MB serverless upload limit (${(file.size / (1024 * 1024)).toFixed(
        1
      )} MB). Please compress or export a smaller file.`
    );
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("purpose", purpose);

  const response = await fetch("/api/parse-document", {
    method: "POST",
    body: formData,
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const msg =
      typeof payload?.message === "string"
        ? payload.message
        : typeof payload?.error?.message === "string"
          ? payload.error.message
          : "Could not extract text from this file. Please try again or paste text directly.";
    throw new Error(msg);
  }

  return payload as ParsedDocumentResponse;
}

export function extractClipboardImages(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return [];
  const images: File[] = [];
  for (const item of Array.from(clipboardData.items)) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      const f = item.getAsFile();
      if (f) {
        const ext = f.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
        const named =
          f.name && f.name !== "image.png"
            ? f
            : new File([f], `pasted-screenshot-${Date.now()}-${images.length + 1}.${ext}`, {
                type: f.type,
              });
        images.push(named);
      }
    }
  }
  return images;
}
