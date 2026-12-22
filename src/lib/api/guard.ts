import "server-only";
import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";

export type ApiErrorCode = "signed_out" | "rate_limited" | "bad_request" | "not_configured" | "no_speech" | "no_profile" | "upstream";

export function apiError(code: ApiErrorCode, status: number, message: string) {
  return NextResponse.json({ code, message }, { status });
}

const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();

/**
 * Per-instance limiter: enough to stop a runaway tab. On serverless hosting each instance counts
 * separately, so move this to a shared store (Upstash, Postgres) before opening sign-ups.
 */
export function allow(key: string, perMinute: number, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  const ok = recent.length < perMinute;
  if (ok) recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, times] of hits) if (now - (times.at(-1) ?? 0) > WINDOW_MS) hits.delete(k);
  return ok;
}

/** Every paid endpoint goes through this: signed in, and under its limit. */
export async function guard(bucket: string, perMinute: number): Promise<{ userId: string } | { response: NextResponse }> {
  const userId = await getUserId();
  if (!userId) return { response: apiError("signed_out", 401, "Sign in to continue.") };
  if (!allow(`${bucket}:${userId}`, perMinute)) {
    return { response: apiError("rate_limited", 429, "That's a lot at once. Wait a minute and try again.") };
  }
  return { userId };
}
