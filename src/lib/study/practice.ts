import type { Exercise } from "@/lib/content/lessons";
import { seededRandom, shuffle } from "@/lib/game/engine";
import { normalize } from "@/lib/language/ptpt";

type Written = Extract<Exercise, { pt: string }>;

/** "Eu" and "tu" may be left out, and please can be said either way, first or last. */
function simplify(sentence: string): string {
  return normalize(sentence).replace(/\bpor favor\b/g, "se faz favor").replace(/^se faz favor (.+)$/, "$1 se faz favor").replace(/^(eu|tu) /, "");
}

/** Stricter than word recall: here the ending is the point, so "trabalha" must not pass for "trabalho". */
export function matchesSentence(answer: string, { pt, accept }: Pick<Written, "pt" | "accept">): boolean {
  return [pt, ...accept].some((right) => simplify(right) === simplify(answer));
}

/** Capitals and full stops would show which tile goes first and last. */
export function tilesFor({ pt, extra }: Extract<Exercise, { kind: "build" }>, seed: number): string[] {
  const words = pt.replace(/[.,!?]/g, "").split(" ");
  return shuffle([words[0].toLowerCase(), ...words.slice(1), ...extra.map((word) => word.toLowerCase())], seededRandom(seed));
}

export function choicesFor({ answer, wrong }: Extract<Exercise, { kind: "choose" }>, seed: number): string[] {
  return shuffle([answer, ...wrong], seededRandom(seed));
}
