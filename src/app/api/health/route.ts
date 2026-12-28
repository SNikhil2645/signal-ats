import { NextResponse } from "next/server";
import { getPublicRuntimeConfig } from "@/lib/env";
import { toHttpErrorResponse } from "@/lib/errors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = getPublicRuntimeConfig();
    return NextResponse.json(
      {
        status: "ok",
        provider: config.provider,
        model: config.model,
        maxFileSizeBytes: config.maxFileSizeBytes,
      },
      { status: 200 }
    );
  } catch (err) {
    const { status, body } = toHttpErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
