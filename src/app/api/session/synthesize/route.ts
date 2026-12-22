import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { isAiConfigured } from "@/lib/ai/provider";
import { getDb } from "@/lib/db/client";
import { getLearner } from "@/lib/db/repo";
import { synthesizeSession } from "@/lib/memory/synthesizer";

export const maxDuration = 60;

const bodySchema = z.object({
  transcript: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) })).min(2).max(100),
});

export async function POST(request: Request) {
  const access = await guard("synthesize", 5);
  if ("response" in access) return access.response;
  if (!isAiConfigured()) return apiError("not_configured", 503, "No AI provider is set up.");
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError("bad_request", 400, "That conversation couldn't be read.");
  const db = await getDb();
  const learner = await getLearner(db, access.userId);
  if (!learner) return apiError("no_profile", 409, "Finish setup first.");
  if (!learner.saveTutorNotes) return NextResponse.json({ factsAdded: 0, eventsAdded: 0 });
  try {
    return NextResponse.json(await synthesizeSession(db, access.userId, body.data.transcript));
  } catch (error) {
    console.error("Session synthesis failed", error);
    return apiError("upstream", 502, "This conversation wasn't added to your notes.");
  }
}
