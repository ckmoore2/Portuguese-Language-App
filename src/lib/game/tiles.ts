import type { DominoEnd, DominoSet, SentenceChain, TilePair } from "@/lib/content/tiles";
import { scoreForMisses, seededRandom, shuffle } from "./engine";

/** Rules for the solo card and tile games. Plain functions: same seed and moves, same game. */

/** Words due for review are dealt first. */
function choosePairs(pairs: readonly TilePair[], count: number, random: () => number, due: readonly string[]): TilePair[] {
  const isDue = new Set(due);
  return shuffle(pairs, random).sort((a, b) => Number(isDue.has(b.id)) - Number(isDue.has(a.id))).slice(0, count);
}

/* ---- Memory ---- */

export const MEMORY_SIZES = [4, 6, 8] as const;
/** "pictures" shows the picture with the word on both cards. */
export type MemoryFace = "pictures" | "words" | "sound";

export interface MemoryCard {
  pair: TilePair;
  side: "left" | "right";
}

export interface MemoryState {
  /** Positions face up and not matched yet. Two of them means the last turn missed. */
  up: readonly number[];
  matched: readonly string[];
  turns: number;
  missed: readonly string[];
}

export const NEW_MEMORY: MemoryState = { up: [], matched: [], turns: 0, missed: [] };

export function dealMemory(pairs: readonly TilePair[], count: number, seed: number, due: readonly string[] = []): MemoryCard[] {
  const random = seededRandom(seed);
  const cards = choosePairs(pairs, count, random, due).flatMap((pair): MemoryCard[] => [{ pair, side: "left" }, { pair, side: "right" }]);
  return shuffle(cards, random);
}

/** A miss stays face up until the next card is turned, so there's no time limit on reading it. */
export function flipCard(state: MemoryState, cards: readonly MemoryCard[], index: number): MemoryState {
  const card = cards[index];
  if (!card || state.matched.includes(card.pair.id)) return state;
  const first = state.up.length === 1 ? state.up[0] : null;
  if (first === index) return state;
  if (first === null) return { ...state, up: [index] };
  const other = cards[first].pair.id;
  const turns = state.turns + 1;
  if (other === card.pair.id) return { ...state, up: [], turns, matched: [...state.matched, other] };
  return { ...state, up: [first, index], turns, missed: [...new Set([...state.missed, other, card.pair.id])] };
}

/* ---- Word pairs ---- */

const PAIRS_PER_ROUND = 5;

export interface PairRound {
  left: readonly TilePair[];
  /** The same pairs in another order, plus any tiles that belong nowhere. */
  right: readonly TilePair[];
}

/** Splits a deck into rounds of up to five, evenly, so the last one is never a single obvious pair. */
export function buildPairRounds(pairs: readonly TilePair[], seed: number, due: readonly string[] = [], extras?: { perRound: number; pool: readonly TilePair[] }): PairRound[] {
  const random = seededRandom(seed);
  const spare = shuffle((extras?.pool ?? []).filter((extra) => pairs.every((pair) => pair.id !== extra.id && pair.right !== extra.right)), random);
  const order = choosePairs(pairs, pairs.length, random, due);
  const rounds = Math.ceil(order.length / PAIRS_PER_ROUND);
  return Array.from({ length: rounds }, (_, i) => {
    const left = order.slice(Math.round((i * order.length) / rounds), Math.round(((i + 1) * order.length) / rounds));
    const perRound = extras?.perRound ?? 0;
    const mixed = shuffle([...left, ...spare.slice(i * perRound, (i + 1) * perRound)], random);
    // A column that lines up exactly would give the answers away.
    return { left, right: mixed.length > 1 && mixed.every((pair, n) => pair === left[n]) ? [...mixed.slice(1), mixed[0]] : mixed };
  });
}

export interface PairState {
  picked: { side: "left" | "right"; id: string } | null;
  matched: readonly string[];
  /** How often each Portuguese word was joined to the wrong tile. */
  misses: Readonly<Record<string, number>>;
  /** The last two tiles that were tried. */
  last: { left: string; right: string; fits: boolean } | null;
}

export const NEW_PAIRS: PairState = { picked: null, matched: [], misses: {}, last: null };

/** Either column can go first. Picking the same tile again lets go of it, and another in the same column swaps. */
export function pickTile(state: PairState, side: "left" | "right", id: string): PairState {
  if (state.matched.includes(id)) return state;
  const { picked } = state;
  if (!picked || picked.side === side) return { ...state, last: null, picked: picked?.id === id ? null : { side, id } };
  const [left, right] = side === "left" ? [id, picked.id] : [picked.id, id];
  if (left === right) return { ...state, picked: null, matched: [...state.matched, left], last: { left, right, fits: true } };
  return { ...state, picked: null, misses: { ...state.misses, [left]: (state.misses[left] ?? 0) + 1 }, last: { left, right, fits: false } };
}

/** Full marks first time, half after a clue, none after the answer was shown. */
export const pairScores = (state: PairState) => state.matched.map((id) => scoreForMisses(state.misses[id] ?? 0));

/** Words missed more than once. One slip isn't enough to bring a word back. */
export const forgotten = (misses: PairState["misses"]) => Object.keys(misses).filter((id) => misses[id] > 1);

/* ---- Dominoes ---- */

export const DOMINO_JOINS = 8;
export const HAND_SIZE = 4;
export type DominoDeck = DominoSet | SentenceChain;

export interface Domino {
  id: number;
  left: DominoEnd;
  right: DominoEnd;
}

export interface DominoTable {
  seed: number;
  /** The end the next tile has to join. */
  open: DominoEnd;
  hand: readonly Domino[];
  /** Tiles laid so far, in order. */
  line: readonly Domino[];
}

export const isChain = (deck: DominoDeck): deck is SentenceChain => "links" in deck;
export const joinsNeeded = (deck: DominoDeck): number => (isChain(deck) ? deck.links.length : DOMINO_JOINS);
export const joins = (table: Pick<DominoTable, "open">, tile: Domino): boolean => tile.left.fit === table.open.fit;
const pick = <T,>(list: readonly T[], random: () => number): T => list[Math.floor(random() * list.length)];

/**
 * Draws tiles until the hand is full. There is always a tile that joins and always one that doesn't,
 * so nobody gets stuck and there's always a choice to make.
 */
function fillHand(set: DominoSet, table: DominoTable): DominoTable {
  const random = seededRandom(table.seed * 97 + table.line.length);
  const hand = [...table.hand];
  let nextId = Math.max(-1, ...table.line.map((tile) => tile.id), ...hand.map((tile) => tile.id)) + 1;
  while (hand.length < HAND_SIZE) {
    const last = hand.length === HAND_SIZE - 1;
    const wanted = (end: DominoEnd) => {
      if (last && !hand.some((tile) => joins(table, tile))) return end.fit === table.open.fit;
      if (last && hand.every((tile) => joins(table, tile))) return end.fit !== table.open.fit;
      return true;
    };
    const held = new Set(hand.map((tile) => tile.left.pt));
    const laid = new Set(table.line.map((tile) => tile.left.pt));
    const free = set.endings.filter((end) => wanted(end) && !held.has(end.pt));
    const unused = free.filter((end) => !laid.has(end.pt));
    hand.push({ id: nextId++, left: pick(unused.length ? unused : free, random), right: pick(set.openings, random) });
  }
  // The new tile would otherwise always sit in the same place.
  return { ...table, hand: shuffle(hand, random) };
}

export function dealDominoes(deck: DominoDeck, seed: number): DominoTable {
  const random = seededRandom(seed);
  if (!isChain(deck)) return fillHand(deck, { seed, open: pick(deck.openings, random), hand: [], line: [] });
  const tile = (rule: string, words: string, from: string, to: string, id: number): Domino => ({ id, left: { pt: rule, en: "", fit: from }, right: { pt: words, en: "", fit: to } });
  const hand = [
    ...deck.links.map((link, i) => tile(link.rule, link.words, `${i}`, `${i + 1}`, i)),
    ...deck.extras.map((extra, i) => tile(extra.rule, extra.words, "extra", "extra", deck.links.length + i)),
  ];
  return { seed, open: { pt: deck.starter, en: "", fit: "0" }, hand: shuffle(hand, random), line: [] };
}

export const isDone = (deck: DominoDeck, table: DominoTable): boolean => table.line.length >= joinsNeeded(deck);

/** Lays a tile from the hand. Returns the same table when it doesn't join. */
export function layDomino(deck: DominoDeck, table: DominoTable, id: number): DominoTable {
  const tile = table.hand.find((held) => held.id === id);
  if (!tile || !joins(table, tile) || isDone(deck, table)) return table;
  const next = { ...table, open: tile.right, hand: table.hand.filter((held) => held !== tile), line: [...table.line, tile] };
  return isChain(deck) || isDone(deck, next) ? next : fillHand(deck, next);
}

export const phraseOf = (opening: DominoEnd, ending: DominoEnd) => ({ pt: `${opening.pt} ${ending.pt}`, en: `${opening.en} ${ending.en}` });
