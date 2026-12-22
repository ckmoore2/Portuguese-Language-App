import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { ADDRESS, DIRECTIONS } from "@/lib/ai/prompts/translate";
import { isAiConfigured, tutorModel } from "@/lib/ai/provider";
import { MAX_TRANSLATE_CHARS, translate } from "@/lib/translate";

export const maxDuration = 60;

const bodySchema = z.object({
  text: z.string().trim().min(1).max(MAX_TRANSLATE_CHARS),
  direction: z.enum(DIRECTIONS),
  address: z.enum(ADDRESS).default("formal"),
});

/** Nothing is saved: people paste letters and contracts here. Don't log the text either. */
export async function POST(request: Request) {
  const access = await guard("translate", 12);
  if ("response" in access) return access.response;
  if (!isAiConfigured()) return apiError("not_configured", 503, "No AI provider is set up.");
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError("bad_request", 400, `Send up to ${MAX_TRANSLATE_CHARS} characters of text.`);
  try {
    const result = await translate({ model: tutorModel(), ...body.data, abortSignal: request.signal });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Name only: a full AI error can include the text that was sent.
    console.error("Translation failed", error instanceof Error ? error.name : "unknown error");
    return apiError("upstream", 502, "The translation didn't come through. Try again.");
  }
}
