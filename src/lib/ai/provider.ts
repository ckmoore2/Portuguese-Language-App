import "server-only";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

/**
 * The only file that knows which company's model is in use.
 * Switch with AI_PROVIDER; override a model id with AI_TUTOR_MODEL or AI_FAST_MODEL.
 */
interface ProviderEntry {
  create: (modelId: string) => LanguageModel;
  keyName: string;
  tutor: string;
  fast: string;
}

const PROVIDERS = {
  anthropic: { create: (id) => anthropic(id), keyName: "ANTHROPIC_API_KEY", tutor: "claude-sonnet-5-6", fast: "claude-haiku-5-5" },
  openai: { create: (id) => openai(id), keyName: "OPENAI_API_KEY", tutor: "gpt-5.6", fast: "gpt-5.4-mini" },
  google: { create: (id) => google(id), keyName: "GOOGLE_GENERATIVE_AI_API_KEY", tutor: "gemini-3.8-flash", fast: "gemini-3.5-flash-lite" },
} satisfies Record<string, ProviderEntry>;

function current(): ProviderEntry {
  const name = process.env.AI_PROVIDER ?? "anthropic";
  if (!Object.hasOwn(PROVIDERS, name)) {
    throw new Error(`AI_PROVIDER="${name}" is not supported. Use one of: ${Object.keys(PROVIDERS).join(", ")}.`);
  }
  return PROVIDERS[name as keyof typeof PROVIDERS];
}

export const isAiConfigured = (): boolean => Boolean(process.env[current().keyName]);

/** Live dialogue. */
export function tutorModel(): LanguageModel {
  const provider = current();
  return provider.create(process.env.AI_TUTOR_MODEL ?? provider.tutor);
}

/** Background grading and memory extraction. */
export function fastModel(): LanguageModel {
  const provider = current();
  return provider.create(process.env.AI_FAST_MODEL ?? provider.fast);
}
