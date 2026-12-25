import { openPacks } from "@/lib/content/bank";
import { FACTS } from "@/lib/content/facts";
import { acceptedPhrases, MISSIONS } from "@/lib/content/missions";
import { TRIVIA } from "@/lib/content/trivia";
import { composeOrder, seededRandom, shuffle } from "@/lib/game/engine";
import type { Mission, MissionItem } from "@/lib/game/types";
import { checkTyped, normalize } from "@/lib/language/ptpt";
import type { Feedback, MatchSettings, QuestionView } from "./types";

/** A question with its answer. Stays on the server; players get the QuestionView part. */
export interface Question extends QuestionView {
  answer: string;
  reveal: Omit<Feedback, "right">;
  itemId?: string;
}

/** Words every region uses, so players in Porto and Lisbon get the same questions. */
const SHARED: ReadonlyArray<{ mission: Mission; item: MissionItem }> = Object.values(MISSIONS).flatMap((mission) =>
  mission.items.filter((item) => !item.regions).map((item) => ({ mission, item })),
);

type Kind = Exclude<Question["kind"], "fact">;
const KINDS: Record<MatchSettings["difficulty"], readonly Kind[]> = {
  starter: ["meaning", "listen", "portuguese"],
  steady: ["meaning", "listen", "portuguese", "unscramble"],
  sharp: ["listen", "portuguese", "type", "unscramble"],
};
const TO_ENGLISH: readonly Kind[] = ["meaning", "listen"];

export function kindsFor({ difficulty, direction }: MatchSettings): Kind[] {
  if (direction === "both") return [...KINDS[difficulty]];
  return KINDS[difficulty].filter((kind) => TO_ENGLISH.includes(kind) === (direction === "to_english"));
}

/** Same seed and turn, same question: that is what makes a match fair. */
export function wordQuestion(seed: number, turn: number, kinds: readonly Kind[], optionCount: number): Question {
  const order = shuffle(SHARED, seededRandom(seed)); // no word repeats until all have been asked
  const { mission, item } = order[turn % order.length];
  const random = seededRandom(seed + 7919 * (turn + 1));
  const kind = kinds[Math.floor(random() * kinds.length)];
  const base = { itemId: item.id, reveal: { answer: item.phrase, en: item.en }, options: [], tiles: [] };

  if (kind === "type") return { ...base, kind, prompt: item.en, answer: item.phrase };
  if (kind === "unscramble") {
    const sentence = composeOrder(mission, [item]);
    return { ...base, kind, prompt: sentence.en, answer: sentence.pt, reveal: { answer: sentence.pt, en: sentence.en }, tiles: shuffle(sentence.pt.split(" "), random) };
  }
  // Wrong choices come from the same setting first, so they're plausible.
  const others = shuffle(SHARED.filter((other) => other.item.en !== item.en), random).sort((a, b) => Number(b.mission === mission) - Number(a.mission === mission));
  const choices = shuffle([item, ...others.slice(0, optionCount - 1).map((other) => other.item)], random);
  // Options are numbered: an item's own id is its Portuguese name, which would give the answer away.
  const options = choices.map((choice, i) => ({ id: String(i), label: kind === "portuguese" ? choice.phrase : choice.en }));
  const prompt = kind === "portuguese" ? item.en : kind === "listen" ? (item.spoken ?? item.phrase) : item.phrase;
  return { ...base, kind, prompt, options, answer: String(choices.indexOf(item)) };
}

export function triviaQuestion(seed: number, turn: number): Question {
  const entry = shuffle(TRIVIA, seededRandom(seed))[turn % TRIVIA.length];
  const labels = shuffle([entry.answer, ...entry.wrong], seededRandom(seed + 7919 * (turn + 1)));
  return {
    kind: "fact", prompt: entry.question, tiles: [], answer: String(labels.indexOf(entry.answer)),
    options: labels.map((label, i) => ({ id: String(i), label })),
    reveal: { answer: entry.answer, source: FACTS.find((fact) => fact.id === entry.factId)?.sources[0] },
  };
}

export function isRight(question: Question, value: string): boolean {
  if (question.kind === "unscramble") return normalize(value) === normalize(question.answer);
  if (question.kind !== "type") return value === question.answer;
  const item = SHARED.find((entry) => entry.item.id === question.itemId)?.item;
  return Boolean(item) && acceptedPhrases(item!).some((phrase) => checkTyped(value, phrase) !== "wrong");
}

export const pickPairs = (seed: number, count: number) => {
  const seen = new Set<string>();
  return shuffle(SHARED, seededRandom(seed)).map((entry) => entry.item).filter((item) => !seen.has(item.en) && seen.add(item.en)).slice(0, count);
};

/** Word Pairs draws on the bank as well, so it has far more words to rotate through than the missions alone. */
export type PairWord = Pick<MissionItem, "phrase" | "en">;
export const pickWordPairs = (seed: number, count: number, now: Date): PairWord[] => {
  const words: PairWord[] = [
    ...SHARED.map(({ item: { phrase, en } }) => ({ phrase, en })),
    ...openPacks(now).filter((pack) => pack.kind === "words").flatMap((pack) => pack.entries.map(({ left, en }) => ({ phrase: left, en }))),
  ];
  const seen = new Set<string>();
  return shuffle(words, seededRandom(seed)).filter((word) => !seen.has(word.en) && seen.add(word.en)).slice(0, count);
};

const letters = (text: string) => normalize(text).replaceAll(" ", "");
const singleWords = () => SHARED.filter(({ item }) => /^[\p{L}]{4,8}$/u.test(item.label));
/** The word for 20 Questions. The next round gives the next word, so none repeats until all have been used. */
export function questionsWord(round: number): MissionItem {
  const words = shuffle(singleWords(), seededRandom(20));
  return words[round % words.length].item;
}
/** One word of four to eight letters. Accents are dropped on the board and shown in the answer. */
export function hiddenWord(seed: number): { item: MissionItem; letters: string; clue: string } {
  const { mission, item } = shuffle(singleWords(), seededRandom(seed))[0];
  return { item, letters: letters(item.label), clue: mission.skill };
}
export function hiddenPhrase(seed: number): MissionItem {
  return shuffle(SHARED.filter(({ item }) => letters(item.label).length >= 7), seededRandom(seed))[0].item;
}
