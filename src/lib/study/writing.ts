import type { WritingPoint, WritingTask } from "@/lib/content/writing";
import { findBrazilianForms, normalize, type BrazilianForm } from "@/lib/language/ptpt";

export interface WritingCheck {
  points: Array<Pick<WritingPoint, "ask" | "hint"> & { found: boolean }>;
  words: number;
  enoughWords: boolean;
  slips: BrazilianForm[];
}

/** Without its accent, "é o" (it's the) is "e o" (and the). */
const NEEDS_ACCENT = /^é (o|a|um|uma)$/;

/** Looks for typical wording only. It can't tell whether a sentence is correct, and the screen says so. */
export function checkWriting(task: WritingTask, text: string): WritingCheck {
  const plain = normalize(text);
  const accented = ` ${text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
  const padded = ` ${plain} `;
  const words = plain ? plain.split(" ").length : 0;
  return {
    points: task.points.map(({ ask, hint, anyOf }) => ({ ask, hint, found: anyOf.some((phrase) => (NEEDS_ACCENT.test(phrase) ? accented.includes(` ${phrase} `) : padded.includes(` ${normalize(phrase)} `))) })),
    words,
    enoughWords: words >= task.minWords,
    slips: findBrazilianForms(text).filter((slip, i, all) => all.findIndex((other) => other.found.toLowerCase() === slip.found.toLowerCase()) === i),
  };
}
