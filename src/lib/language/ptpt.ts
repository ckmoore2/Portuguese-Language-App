/**
 * European Portuguese guard rails: a deterministic check for Brazilian forms, plus the
 * accent-insensitive matching used to grade spoken answers.
 *
 * This is a tripwire, not a grammar checker. It catches common, unambiguous slips; a clean
 * result does not prove a sentence is good European Portuguese.
 */
export interface BrazilianForm {
  found: string;
  suggestion: string;
}

const LEXICAL: ReadonlyArray<readonly [RegExp, string]> = (
  [
    ["café da manhã", "pequeno-almoço"],
    ["ônibus", "autocarro"],
    ["celular(?:es)?", "telemóvel"],
    ["banheiros?", "casa de banho"],
    ["trem|trens", "comboio"],
    ["bondes?", "elétrico"],
    ["geladeiras?", "frigorífico"],
    ["sucos?", "sumo"],
    ["xícaras?", "chávena"],
    ["garçom|garçons|garçonete", "empregado de mesa"],
    ["açougues?", "talho"],
    ["pedestres?", "peão"],
    ["usuári[oa]s?", "utilizador"],
    ["equipes?", "equipa"],
    ["contatos?", "contacto"],
    ["registros?", "registo"],
    ["esportes?", "desporto"],
    ["bebês?", "bebé"],
    ["econômic[oa]s?", "económico"],
    ["acadêmic[oa]s?", "académico"],
    ["gêneros?", "género"],
    ["termômetros?", "termómetro"],
    ["aluguéis", "alugueres / rendas"],
    ["a gente vai", "nós vamos / vamos"],
  ] as const
).map(([source, suggestion]) => [new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, "giu"), suggestion] as const);

/** "estou fazendo" is Brazilian usage; standard European Portuguese prefers "estou a fazer". */
const GERUND = /(?<!\p{L})(?:estou|estás|está|estamos|estão|estava|estavam|estávamos)\s+(\p{L}+(?:ando|endo|indo))(?!\p{L})/giu;
const NOT_GERUNDS = new Set(["quando", "lindo", "vindo", "bem-vindo", "comando", "bando"]);

/** European Portuguese does not open a sentence with an object pronoun: "Chamo-me", not "Me chamo". */
const INITIAL_CLITIC = /(?:^|[.!?«"]\s*)((?:Me|Te|Lhe|Lhes)\s+\p{L}+)/gu;

export function findBrazilianForms(portuguese: string): BrazilianForm[] {
  const hits: BrazilianForm[] = [];
  for (const [pattern, suggestion] of LEXICAL) {
    for (const match of portuguese.matchAll(pattern)) hits.push({ found: match[0], suggestion });
  }
  for (const match of portuguese.matchAll(GERUND)) {
    if (!NOT_GERUNDS.has(match[1].toLowerCase())) hits.push({ found: match[0], suggestion: "estar a + infinitive" });
  }
  for (const match of portuguese.matchAll(INITIAL_CLITIC)) {
    hits.push({ found: match[1], suggestion: "verb first, then the pronoun (Chamo-me…)" });
  }
  return hits;
}

/** The tutor marks Portuguese with **double asterisks**; only those spans are checked or spoken. */
export function portugueseSpans(markdown: string): string[] {
  return [...markdown.matchAll(/\*\*(.+?)\*\*/gs)].map((m) => m[1].trim()).filter(Boolean);
}

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\be mail\b/g, "email"); // both spellings are in use
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[b.length];
}

export function similarity(a: string, b: string): number {
  const longest = Math.max(a.length, b.length);
  return longest === 0 ? 1 : 1 - editDistance(a, b) / longest;
}

const WORD_MATCH = 0.75;

/** True when every word of `phrase` appears in order, back to back, in the transcript. */
export function transcriptContains(transcript: string, phrase: string): boolean {
  const heard = normalize(transcript).split(" ");
  const wanted = normalize(phrase).split(" ");
  for (let start = 0; start + wanted.length <= heard.length; start++) {
    if (wanted.every((word, i) => similarity(word, heard[start + i]) >= WORD_MATCH)) return true;
  }
  return false;
}

const ARTICLES = new Set(["um", "uma", "uns", "umas", "o", "a", "os", "as"]);

export type TypedResult = "right" | "article" | "wrong";

/**
 * Grades a typed answer. Missing accents and one slip in a longer word are fine, because the correct
 * spelling is always shown afterwards. A wrong or missing article is reported, not failed.
 */
export function checkTyped(answer: string, phrase: string): TypedResult {
  const split = (text: string) => normalize(text).split(" ").filter(Boolean);
  const content = (words: string[]) => words.filter((word) => !ARTICLES.has(word));
  const [typed, wanted] = [split(answer), split(phrase)];
  const [typedContent, wantedContent] = [content(typed), content(wanted)];
  const same = typedContent.length === wantedContent.length && wantedContent.every((word, i) => similarity(word, typedContent[i]) >= WORD_MATCH);
  if (!same || wantedContent.length === 0) return "wrong";
  const articles = (words: string[]) => words.filter((word) => ARTICLES.has(word)).join(" ");
  return articles(typed) === articles(wanted) ? "right" : "article";
}

/** First letters with a gap for the rest: "um galão" becomes "u… g…". */
export function firstLetters(phrase: string): string {
  return phrase.split(" ").map((word) => (word.length > 1 ? `${word[0]}…` : word)).join(" ");
}

export interface WordMatch {
  word: string;
  ok: boolean;
}

/** Order-insensitive word check, used when only plain speech recognition is available. */
export function compareWords(reference: string, transcript: string): { words: WordMatch[]; score: number } {
  const pool = normalize(transcript).split(" ").filter(Boolean);
  const words = reference
    .split(/\s+/)
    .filter((w) => normalize(w))
    .map((word) => {
      const index = pool.findIndex((heard) => similarity(normalize(word), heard) >= WORD_MATCH);
      if (index >= 0) pool.splice(index, 1);
      return { word, ok: index >= 0 };
    });
  const score = words.length ? Math.round((100 * words.filter((w) => w.ok).length) / words.length) : 0;
  return { words, score };
}
