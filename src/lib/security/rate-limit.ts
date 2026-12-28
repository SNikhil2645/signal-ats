import { AppError } from "@/lib/errors";

interface RateLimitEntry {
  timestamps: number[];
}

const buckets = new Map<string, RateLimitEntry>();
const MAX_BUCKETS = 2000;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-anonymous";
}

function pruneBuckets(now: number, windowMs: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, entry] of buckets.entries()) {
    const fresh = entry.timestamps.filter((t) => now - t < windowMs);
    if (fresh.length === 0) {
      buckets.delete(key);
    } else {
      entry.timestamps = fresh;
    }
  }
}

/**
 * Lightweight in-memory sliding-window rate limiter for MVP public protection.
 * Note: Serverless cold starts reset this map; upgrade to Upstash Redis for distributed limits.
 */
export function enforceRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): void {
  const now = Date.now();
  pruneBuckets(now, windowMs);

  const entry = buckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    throw new AppError({
      code: "RATE_LIMITED",
      statusCode: 429,
      message: `Too many analysis requests. Please wait about ${retryAfterSec} seconds and try again.`,
      retryable: true,
    });
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);
}
