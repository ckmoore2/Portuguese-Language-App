import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { getRecognizer } from "@/lib/audio/stt";
import { NoSpeechError, SpeechNotConfiguredError } from "@/lib/audio/types";
import { isSupportedWav, MAX_WAV_BYTES } from "@/lib/audio/wav";

/** With a reference: score a known text read aloud. Without: just write down what was said. */
const referenceSchema = z.string().trim().min(1).max(400).nullable();

export async function POST(request: Request) {
  const access = await guard("transcribe", 30);
  if ("response" in access) return access.response;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_WAV_BYTES + 4096) {
    return apiError("bad_request", 413, "That recording is too long.");
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  const reference = referenceSchema.safeParse(form?.get("reference") ?? null);
  if (!(file instanceof File) || file.size > MAX_WAV_BYTES || !reference.success) {
    return apiError("bad_request", 400, "Send a WAV recording.");
  }
  const wav = await file.arrayBuffer();
  if (!isSupportedWav(wav)) return apiError("bad_request", 400, "Send 16 kHz mono WAV, 25 seconds or less.");

  try {
    // Audio is passed straight through and never stored.
    const recognizer = getRecognizer();
    if (reference.data) return NextResponse.json({ assessment: await recognizer.assess(wav, reference.data) });
    return NextResponse.json({ transcript: await recognizer.transcribe(wav) });
  } catch (error) {
    if (error instanceof SpeechNotConfiguredError) return apiError("not_configured", 503, "No speech service is set up.");
    if (error instanceof NoSpeechError) return apiError("no_speech", 422, "No speech came through. Move closer to the mic and try again.");
    console.error("Speech recognition failed", error);
    return apiError("upstream", 502, "The recording couldn't be checked. Try again.");
  }
}
