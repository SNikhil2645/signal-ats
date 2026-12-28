import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { AppError, toHttpErrorResponse } from "@/lib/errors";
import { parseDocumentFile } from "@/lib/parsers";
import { validateUploadedResumeFile } from "@/lib/security/file-validation";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const env = getEnv();
    const clientIp = getClientIp(request);
    enforceRateLimit(clientIp, env.RATE_LIMIT_MAX_REQUESTS * 2, env.RATE_LIMIT_WINDOW_MS);

    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: "Expected multipart/form-data containing a file to parse.",
        retryable: false,
      });
    }

    const formData = await request.formData();
    const entry = formData.get("file");
    const rawPurpose = formData.get("purpose");
    const purpose =
      rawPurpose === "jd" || rawPurpose === "resume" ? rawPurpose : "document";

    if (!(entry instanceof File) || entry.size <= 0) {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: "Please attach a non-empty document or image file.",
        retryable: false,
      });
    }

    const arrayBuf = await entry.arrayBuffer();
    const validated = validateUploadedResumeFile(
      {
        fileName: entry.name || "upload",
        mimeType: entry.type,
        sizeBytes: entry.size,
        buffer: new Uint8Array(arrayBuf),
      },
      env.MAX_FILE_SIZE_BYTES
    );

    const parsed = await parseDocumentFile(validated.buffer, validated.kind, purpose);

    return NextResponse.json(
      {
        text: parsed.text,
        wordCount: parsed.wordCount,
        charCount: parsed.charCount,
        truncated: parsed.truncated,
        fileType: parsed.fileType,
        fileName: validated.fileName,
        method: parsed.method,
        elapsedMs: Date.now() - startedAt,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
