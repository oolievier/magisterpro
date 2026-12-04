import type { NextRequest } from "next/server";

/* Kleine in-memory limiter voor publieke routes. Op serverless geldt de limiet
 * per instantie; dat beperkt massaal misbruik, maar vervangt geen edge-rate-limit. */

const buckets = new Map<string, { count: number; resetAt: number }>();
const globalStore = globalThis as typeof globalThis & { __magisterRateBuckets?: Map<string, { count: number; resetAt: number }> };
const store = (globalStore.__magisterRateBuckets ??= buckets);

/** Vertrouw platform-headers alleen op Vercel; anders de laatste hop van x-forwarded-for. */
export function clientIp(request: NextRequest | Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const lastHop = forwarded.split(",").map((part) => part.trim()).filter(Boolean).pop() ?? "";
  if (process.env.VERCEL) {
    return request.headers.get("x-real-ip")?.trim() || lastHop || "onbekend";
  }
  return lastHop || "lokaal";
}

export function withinLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const current = store.get(key);
  if (!current || now >= current.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= max) return false;
  current.count += 1;
  return true;
}
