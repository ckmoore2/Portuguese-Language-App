import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { WRITING_STEPS } from "@/lib/ai/prompts/writing";
import { isAiConfigured, tutorModel } from "@/lib/ai/provider";
import { findWriting, MAX_WRITING_CHARS } from "@/lib/content/writing";
import { writingClues, writingCorrection } from "@/lib/study/feedback";

export const maxDuration = 60;

const bodySchema = z.object({
  taskId: z.string().max(60),
  step: z.enum(WRITING_STEPS),
  text: z.string().trim().min(1).max(MAX_WRITING_CHARS),
});

/** Nothing is saved. Don't log the text either. */
export async function POST(request: Request) {
  const access = await guard("writing", 10);
  if ("response" in access) return access.response;
  if (!isAiConfigured()) return apiError("not_configured", 503, "No AI provider is set up.");
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  const task = body.success ? findWriting(body.data.taskId) : undefined;
  if (!body.success || !task) return apiError("bad_request", 400, `Send up to ${MAX_WRITING_CHARS} characters of text.`);
  try {
    const input = { model: tutorModel(), task, text: body.data.text, abortSignal: request.signal };
    const result = body.data.step === "clues" ? await writingClues(input) : await writingCorrection(input);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Name only: a full AI error can include the text that was sent.
    console.error("Writing feedback failed", error instanceof Error ? error.name : "unknown error");
    return apiError("upstream", 502, "The feedback didn't come through. Try again.");
  }
}
