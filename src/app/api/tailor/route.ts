import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { AppError, toHttpErrorResponse } from "@/lib/errors";
import { enforceRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { tailorResumePipeline } from "@/lib/services/tailor-resume";
import { tailorRequestSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const env = getEnv();
    const clientIp = getClientIp(request);
    enforceRateLimit(clientIp, env.RATE_LIMIT_MAX_REQUESTS, env.RATE_LIMIT_WINDOW_MS);

    let jsonBody: unknown;
    try {
      jsonBody = await request.json();
    } catch {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message: "Expected valid JSON body for resume tailoring.",
        retryable: false,
      });
    }

    const parsed = tailorRequestSchema.safeParse(jsonBody);
    if (!parsed.success) {
      throw new AppError({
        code: "INVALID_INPUT",
        statusCode: 400,
        message:
          parsed.error.issues[0]?.message ?? "Invalid tailoring request payload.",
        retryable: false,
      });
    }

    const result = await tailorResumePipeline(parsed.data);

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
