import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { AppError, toHttpErrorResponse } from "@/lib/errors";
import { parseResumeFile } from "@/lib/parsers";
import { cleanAndValidateResumeText } from "@/lib/parsers/text-clean";
import { validateUploadedResumeFile } from "@/lib/security/file-validation";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { analyzeResumePipeline } from "@/lib/services/analyze-resume";
import { jobDescriptionSchema, resumeTextInputSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const env = getEnv();

    // 1. Rate limiting guard
    const clientIp = getClientIp(request);
    enforceRateLimit(clientIp, env.RATE_LIMIT_MAX_REQUESTS, env.RATE_LIMIT_WINDOW_MS);

    // 2. Content-Type check
    const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!contentType.includes("multipart/form-data")) {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: "Expected multipart/form-data containing your resume and job description.",
        retryable: false,
      });
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: "Could not read form upload payload. Please try again.",
        retryable: false,
      });
    }

    // 3. Validate Job Description
    const rawJd = formData.get("jobDescription");
    const jdParsed = jobDescriptionSchema.safeParse(typeof rawJd === "string" ? rawJd : "");
    if (!jdParsed.success) {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: jdParsed.error.issues[0]?.message ?? "Please provide a valid job description.",
        retryable: false,
      });
    }

    // 4. Validate & parse resume (supports uploaded PDF/DOCX OR pasted text)
    const uploadedEntry = formData.get("resume");
    const pastedEntry = formData.get("resumeText");

    let resumeText = "";
    let fileType:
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
      | "webp"
      | "text" = "text";
    let fileName: string | null = null;
    let wordCount = 0;
    let truncated = false;

    if (uploadedEntry instanceof File && uploadedEntry.size > 0) {
      const arrayBuf = await uploadedEntry.arrayBuffer();
      const buffer = new Uint8Array(arrayBuf);

      const validated = validateUploadedResumeFile(
        {
          fileName: uploadedEntry.name,
          mimeType: uploadedEntry.type,
          sizeBytes: uploadedEntry.size,
          buffer,
        },
        env.MAX_FILE_SIZE_BYTES
      );

      const parsedDoc = await parseResumeFile(validated.buffer, validated.kind);
      resumeText = parsedDoc.text;
      fileType = validated.kind;
      fileName = validated.fileName;
      wordCount = parsedDoc.wordCount;
      truncated = parsedDoc.truncated;
    } else if (typeof pastedEntry === "string" && pastedEntry.trim().length > 0) {
      const textParsed = resumeTextInputSchema.safeParse(pastedEntry);
      if (!textParsed.success) {
        throw new AppError({
          code: "INVALID_INPUT",
          statusCode: 400,
          message: textParsed.error.issues[0]?.message ?? "Please provide valid resume text.",
          retryable: false,
        });
      }
      const cleaned = cleanAndValidateResumeText(textParsed.data, "text");
      resumeText = cleaned.text;
      fileType = "text";
      fileName = "Pasted resume text";
      wordCount = cleaned.wordCount;
      truncated = cleaned.truncated;
    } else {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: "Please upload a PDF/DOCX resume or paste your resume text before analyzing.",
        retryable: false,
      });
    }

    // 5. Run end-to-end pipeline
    const result = await analyzeResumePipeline({
      resumeText,
      jobDescription: jdParsed.data,
      fileType,
      fileName,
      wordCount,
      truncated,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
