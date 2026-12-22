import "server-only";
import { generateText, Output } from "ai";
import { EMBEDDING_MODEL, embedTexts } from "@/lib/ai/embeddings";
import { SYNTHESIZER_PROMPT, synthesisSchema } from "@/lib/ai/prompts/synthesizer";
import { fastModel } from "@/lib/ai/provider";
import type { Db } from "@/lib/db/client";
import { addContext, addEvents, updatePedagogy } from "@/lib/db/repo";
import { findBrazilianForms } from "@/lib/language/ptpt";

export interface TranscriptTurn {
  role: "user" | "assistant";
  text: string;
}

const SUPPORT_DELTA = { less: -1, same: 0, more: 1 } as const;

export async function synthesizeSession(db: Db, userId: string, transcript: TranscriptTurn[]) {
  const { output } = await generateText({
    model: fastModel(),
    instructions: SYNTHESIZER_PROMPT,
    prompt: JSON.stringify(transcript),
    output: Output.object({ schema: synthesisSchema }),
  });

  const facts = output.facts
    .slice(0, 5)
    .map((fact) => ({ ...fact, text: fact.text.trim().slice(0, 300) }))
    .filter((fact) => fact.text);
  const vectors = await embedTexts(facts.map((fact) => fact.text)).catch((error: unknown) => {
    console.error("Embedding failed; saving facts without vectors", error);
    return null;
  });
  const factsAdded = await addContext(
    db,
    userId,
    facts.map((fact, i) => ({
      category: fact.category,
      factText: fact.text,
      embedding: vectors?.[i] ?? null,
      embeddingModel: vectors?.[i] ? EMBEDDING_MODEL : null,
    })),
  );

  // A "correction" that contains a Brazilian form would teach the wrong thing, so drop it.
  const events = output.events.slice(0, 8).filter((event) => findBrazilianForms(event.note).length === 0);
  await addEvents(
    db,
    userId,
    events.map((event) => ({
      eventType: event.type,
      conceptTag: event.conceptTag.slice(0, 80),
      userSnippet: event.snippet.slice(0, 300),
      correctionOrNote: event.note.slice(0, 500),
    })),
  );
  await updatePedagogy(db, userId, {
    scaffoldingDelta: SUPPORT_DELTA[output.supportChange],
    preferredStyle: output.preferredStyle,
  });
  return { factsAdded, eventsAdded: events.length };
}
