import { createUIMessageStreamResponse, streamText, toUIMessageStream, type ModelMessage } from "ai";
import { z } from "zod";
import { apiError, guard } from "@/lib/api/guard";
import { isAiConfigured, tutorModel } from "@/lib/ai/provider";
import { TUTOR_MODES, tutorPrompt } from "@/lib/ai/prompts/tutor";
import { getDb } from "@/lib/db/client";
import { getLearner } from "@/lib/db/repo";
import { missionTypeSchema } from "@/lib/domain";
import { findBrazilianForms, portugueseSpans } from "@/lib/language/ptpt";
import { buildBriefing } from "@/lib/memory/retriever";

export const maxDuration = 60;
const HISTORY = 20;

const bodySchema = z.object({
  mode: z.enum(TUTOR_MODES),
  mission: missionTypeSchema,
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        parts: z.array(z.looseObject({ type: z.string(), text: z.string().max(4000).optional() })).max(50),
      }),
    )
    .min(1)
    .max(200),
});

export async function POST(request: Request) {
  const access = await guard("chat", 15);
  if ("response" in access) return access.response;
  if (!isAiConfigured()) return apiError("not_configured", 503, "No AI provider is set up.");
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return apiError("bad_request", 400, "That message couldn't be read.");

  // Keep only text the browser is allowed to send: no system messages, no tool parts.
  const messages: ModelMessage[] = body.data.messages
    .slice(-HISTORY)
    .map(({ role, parts }) => ({ role, content: parts.map((p) => (p.type === "text" ? (p.text ?? "") : "")).join("").trim() }))
    .filter((message) => message.content);
  while (messages[0]?.role === "assistant") messages.shift();
  const last = messages.at(-1);
  if (last?.role !== "user") return apiError("bad_request", 400, "Write a message first.");

  const db = await getDb();
  const learner = await getLearner(db, access.userId);
  if (!learner) return apiError("no_profile", 409, "Finish setup first.");
  const briefing = await buildBriefing(db, learner, String(last.content));

  const result = streamText({
    model: tutorModel(),
    instructions: tutorPrompt(briefing, body.data.mode, body.data.mission),
    messages,
    maxOutputTokens: 1500,
    abortSignal: request.signal,
    onEnd: ({ text }) => {
      const slips = portugueseSpans(text).flatMap(findBrazilianForms);
      if (slips.length) console.warn("Tutor used Brazilian forms", slips);
    },
  });
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream,
      onError: (error) => {
        console.error("Tutor reply failed", error);
        return "The tutor couldn't reply. Try again.";
      },
    }),
  });
}
