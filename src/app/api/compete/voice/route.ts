import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { getRecognizer } from "@/lib/audio/stt";
import { NoSpeechError, SpeechNotConfiguredError } from "@/lib/audio/types";
import { isSupportedWav, MAX_WAV_BYTES, WAV_RATE } from "@/lib/audio/wav";
import { presentMatch } from "@/lib/compete/present";
import { CHECK_IN_SECONDS, shadowLines } from "@/lib/compete/shadow";
import { getDb } from "@/lib/db/client";
import { awardBadges, getMatch, getPlayer, moveInMatch, recordVoiceCheckIn } from "@/lib/db/repo";

const MIN_CHECK_IN_MS = 2000;
const MIN_CHECK_IN_WORDS = 3;

/**
 * Scores a recording on the server, so nobody can post a made-up speaking score.
 * With a match id it's the next line of Say It Clearly. Without one it's a pod check-in.
 * The recording is passed to the speech service and dropped. Its words are never saved.
 */
export async function POST(request: Request) {
  const access = await guard("voice", 20);
  if ("response" in access) return access.response;
  if (Number(request.headers.get("content-length") ?? 0) > MAX_WAV_BYTES + 4096) return apiError("bad_request", 413, "That recording is too long.");
  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  const matchId = z.uuid().nullable().safeParse(form?.get("match") ?? null);
  if (!(file instanceof File) || file.size > MAX_WAV_BYTES || !matchId.success) return apiError("bad_request", 400, "Send a WAV recording.");
  const wav = await file.arrayBuffer();
  if (!isSupportedWav(wav)) return apiError("bad_request", 400, "Send 16 kHz mono WAV, 25 seconds or less.");
  const ms = Math.round((wav.byteLength - 44) / 2 / (WAV_RATE / 1000));

  const { userId } = access;
  const db = await getDb();
  if (!(await getPlayer(db, userId))) return apiError("no_profile", 409, "Join the games first.");
  try {
    const recognizer = getRecognizer();
    if (!matchId.data) {
      const transcript = await recognizer.transcribe(wav);
      const words = transcript.split(/\s+/).filter(Boolean).length;
      if (ms < MIN_CHECK_IN_MS || ms > (CHECK_IN_SECONDS + 2) * 1000 || words < MIN_CHECK_IN_WORDS) {
        return apiError("no_speech", 422, "Say a full sentence in Portuguese, in 15 seconds or less.");
      }
      await recordVoiceCheckIn(db, userId);
      await awardBadges(db, userId);
      return NextResponse.json({ transcript });
    }
    const before = await getMatch(db, userId, matchId.data);
    const state = before?.state;
    if (!before || state?.game !== "shadow" || state.finishedAt !== null) return apiError("bad_request", 409, "There's no line to read right now.");
    const { score } = await recognizer.assess(wav, shadowLines(state.seed)[state.turn]);
    const after = await moveInMatch(db, userId, matchId.data, { type: "speech", turn: state.turn, score: Math.round(score), ms });
    if (after?.finishedAt) await awardBadges(db, userId);
    const match = await getMatch(db, userId, matchId.data);
    return NextResponse.json({ score: Math.round(score), match: match && presentMatch(match) });
  } catch (error) {
    if (error instanceof SpeechNotConfiguredError) return apiError("not_configured", 503, "No speech service is set up.");
    if (error instanceof NoSpeechError) return apiError("no_speech", 422, "No speech came through. Move closer to the mic and try again.");
    console.error("Voice scoring failed", error);
    return apiError("upstream", 502, "The recording couldn't be checked. Try again.");
  }
}
