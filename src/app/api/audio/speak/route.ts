import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { getSynthesizer } from "@/lib/audio/tts";
import { SpeechNotConfiguredError } from "@/lib/audio/types";

const bodySchema = z.object({ text: z.string().trim().min(1).max(400), rate: z.enum(["normal", "slow"]).default("normal") });

export async function POST(request: Request) {
  const access = await guard("speak", 60);
  if ("response" in access) return access.response;
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError("bad_request", 400, "Send up to 400 characters of text.");
  try {
    const { audio, contentType } = await getSynthesizer().synthesize(body.data.text, body.data.rate);
    return new Response(audio, { headers: { "Content-Type": contentType, "Cache-Control": "private, max-age=86400" } });
  } catch (error) {
    if (error instanceof SpeechNotConfiguredError) return apiError("not_configured", 503, "No speech service is set up.");
    console.error("Speech synthesis failed", error);
    return apiError("upstream", 502, "The audio didn't load. Try again.");
  }
}
