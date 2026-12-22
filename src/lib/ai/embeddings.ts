import "server-only";
import { openai } from "@ai-sdk/openai";
import { embedMany } from "ai";
import { EMBEDDING_DIMENSIONS } from "@/lib/db/schema";

/**
 * Independent of the chat provider, so chat models can change without touching stored vectors.
 * Changing EMBEDDING_MODEL does mean re-embedding user_context: vectors from different
 * models are not comparable. Rows from an older model are ignored until then.
 */
export const EMBEDDING_MODEL = "text-embedding-3-small";

export const areEmbeddingsConfigured = (): boolean => Boolean(process.env.OPENAI_API_KEY);

/** Returns null when no key is set; callers fall back to the most recent facts. */
export async function embedTexts(texts: string[]): Promise<number[][] | null> {
  if (texts.length === 0) return [];
  if (!areEmbeddingsConfigured()) return null;
  const { embeddings } = await embedMany({
    model: openai.embedding(EMBEDDING_MODEL),
    values: texts,
    providerOptions: { openai: { dimensions: EMBEDDING_DIMENSIONS } },
  });
  return embeddings;
}
