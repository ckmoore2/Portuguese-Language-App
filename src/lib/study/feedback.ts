import { generateText, Output, type LanguageModel } from "ai";
import { cluesSchema, correctionSchema, writingPrompt } from "@/lib/ai/prompts/writing";
import { unitOf } from "@/lib/content/curriculum";
import type { WritingTask } from "@/lib/content/writing";
import { findBrazilianForms, normalize, type BrazilianForm } from "@/lib/language/ptpt";

export interface Clues {
  understood: boolean;
  good: string;
  /** An empty quote means the clue is about the text as a whole. */
  clues: Array<{ quote: string; clue: string }>;
}
export interface Correction {
  corrected: string;
  changes: Array<{ change: string; why: string }>;
  /** Brazilian forms in the AI's own text. Shown as a warning. */
  slips: BrazilianForm[];
}

interface Request {
  model: LanguageModel;
  task: WritingTask;
  text: string;
  abortSignal?: AbortSignal;
}

const MAX_OUTPUT_TOKENS = 4000; // room for the model's thinking as well as the answer

export async function writingClues({ model, task, text, abortSignal }: Request): Promise<Clues> {
  const { output } = await generateText({
    model, instructions: writingPrompt("clues", task, task.level ?? unitOf(task.id)?.level ?? "A1"), prompt: JSON.stringify({ text }),
    output: Output.object({ schema: cluesSchema }), maxOutputTokens: MAX_OUTPUT_TOKENS, abortSignal,
  });
  // Don't show a quote the learner didn't write. The clue stays, or a real problem would look like "nothing to fix".
  const wrote = (quote: string) => Boolean(normalize(quote)) && normalize(text).includes(normalize(quote));
  const clues = output.clues.slice(0, 3).map(({ quote, clue }) => ({ quote: wrote(quote) ? quote : "", clue }));
  return { understood: output.understood, good: output.good.trim(), clues };
}

export async function writingCorrection({ model, task, text, abortSignal }: Request): Promise<Correction> {
  const { output } = await generateText({
    model, instructions: writingPrompt("correction", task, task.level ?? unitOf(task.id)?.level ?? "A1"), prompt: JSON.stringify({ text }),
    output: Output.object({ schema: correctionSchema }), maxOutputTokens: MAX_OUTPUT_TOKENS, abortSignal,
  });
  const corrected = output.corrected.trim();
  return { corrected, changes: output.changes.slice(0, 4), slips: findBrazilianForms(corrected) };
}
