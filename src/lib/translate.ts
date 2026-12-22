import { generateText, Output, type LanguageModel } from "ai";
import { translatePrompt, translationSchema, type Address, type Direction } from "@/lib/ai/prompts/translate";
import { findBrazilianForms, type BrazilianForm } from "@/lib/language/ptpt";

export const MAX_TRANSLATE_CHARS = 1000;

export interface Translation {
  translation: string;
  note: string;
  /** Brazilian forms still in the Portuguese after a second try. */
  slips: BrazilianForm[];
}

interface Request {
  model: LanguageModel;
  text: string;
  direction: Direction;
  address: Address;
  abortSignal?: AbortSignal;
}

/** Checks the Portuguese for Brazilian forms. If any turn up, asks once more and names them. */
export async function translate({ model, text, direction, address, abortSignal }: Request): Promise<Translation> {
  const ask = async (avoid: BrazilianForm[]) => {
    const { output } = await generateText({
      model,
      instructions: translatePrompt(direction, address),
      prompt: JSON.stringify({ text, ...(avoid.length ? { avoid: avoid.map((slip) => `${slip.found} (Portugal: ${slip.suggestion})`) } : {}) }),
      output: Output.object({ schema: translationSchema }),
      maxOutputTokens: 6000, // room for the model's thinking as well as the answer
      abortSignal,
    });
    return { translation: output.translation.trim(), note: output.note.trim() };
  };

  const first = await ask([]);
  if (direction === "pt-en") return { ...first, slips: [] };
  const slips = findBrazilianForms(first.translation);
  if (slips.length === 0) return { ...first, slips };
  const second = await ask(slips);
  return { ...second, slips: findBrazilianForms(second.translation) };
}
