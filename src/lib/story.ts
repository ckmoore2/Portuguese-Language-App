import { generateText, Output, type LanguageModel } from "ai";
import { STORY_CHECK, storyCheckSchema } from "@/lib/ai/prompts/story";
import { findBrazilianForms } from "@/lib/language/ptpt";

export const MAX_STORY_LINE = 140;
export type StoryCheck = { verdict: "ok" | "mistake" | "not_allowed" | "brazilian"; corrected: string; reason: string };

/** Brazilian forms are caught here first, free, and cost no life: the learner just tries again. */
export async function checkStoryLine(model: () => LanguageModel, earlier: readonly string[], line: string): Promise<StoryCheck> {
  const slips = findBrazilianForms(line);
  if (slips.length) {
    return { verdict: "brazilian", corrected: "", reason: slips.map((slip) => `In Portugal, "${slip.found}" is "${slip.suggestion}".`).join(" ") };
  }
  const { output } = await generateText({
    model: model(), instructions: STORY_CHECK, prompt: JSON.stringify({ earlier, new_line: line }),
    output: Output.object({ schema: storyCheckSchema }), maxOutputTokens: 3000,
  });
  // Never teach a "correction" that is itself Brazilian.
  return { ...output, corrected: findBrazilianForms(output.corrected).length ? "" : output.corrected };
}
