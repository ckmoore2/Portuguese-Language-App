import { describe, expect, it } from "vitest";
import { findLesson } from "@/lib/content/lessons";
import { chainSentence, decksFor, DOMINO_SETS, SENTENCE_CHAINS, WORD_DECKS } from "@/lib/content/tiles";
import { REGIONS } from "@/lib/domain";
import {
  buildPairRounds, dealDominoes, dealMemory, DOMINO_JOINS, flipCard, forgotten, HAND_SIZE, isDone, joins, layDomino, MEMORY_SIZES,
  NEW_MEMORY, NEW_PAIRS, pairScores, phraseOf, pickTile,
} from "@/lib/game/tiles";
import { findBrazilianForms } from "@/lib/language/ptpt";

const unique = (list: readonly string[]) => new Set(list.map((text) => text.toLowerCase())).size === list.length;
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 37 + 1);

describe("tile content", () => {
  it("has enough different pairs in every deck and region, with one right answer each", () => {
    for (const region of REGIONS) {
      const decks = decksFor(region);
      expect(unique(decks.map((deck) => deck.id))).toBe(true);
      expect(unique(decks.map((deck) => deck.title))).toBe(true);
      for (const deck of decks) {
        expect(deck.pairs.length, deck.id).toBeGreaterThanOrEqual(Math.max(...MEMORY_SIZES));
        for (const side of ["id", "left", "right"] as const) expect(unique(deck.pairs.map((pair) => pair[side])), `${deck.id} ${side}`).toBe(true);
        expect(deck.pairs.filter((pair) => !pair.icon).map((pair) => pair.id), deck.id).toEqual([]);
        expect(new Set(deck.pairs.map((pair) => pair.icon)).size, deck.id).toBe(deck.pairs.length);
      }
    }
  });
  it("only repeats a word across the hand-written decks when the task is different", () => {
    const written = WORD_DECKS.flatMap((deck) => deck.pairs.map((pair) => `${pair.left}|${pair.right}`));
    expect(unique(written)).toBe(true);
    const ids = [...DOMINO_SETS.map((set) => set.id), ...SENTENCE_CHAINS.map((chain) => chain.id)];
    expect(unique(ids)).toBe(true);
  });
  it("uses European Portuguese everywhere", () => {
    const text = [
      ...WORD_DECKS.flatMap((deck) => deck.pairs.flatMap((pair) => [pair.spoken, pair.left])),
      ...DOMINO_SETS.flatMap((set) => set.openings.flatMap((opening) => set.endings.filter((ending) => ending.fit === opening.fit).map((ending) => phraseOf(opening, ending).pt))),
      ...SENTENCE_CHAINS.map(chainSentence),
    ];
    expect(text.flatMap(findBrazilianForms)).toEqual([]);
  });
  it("gives each domino pattern a clue, a real lesson and enough tiles", () => {
    for (const set of DOMINO_SETS) {
      const fits = new Set(set.openings.map((end) => end.fit));
      expect(new Set(set.endings.map((end) => end.fit)), set.id).toEqual(fits);
      expect(new Set(Object.keys(set.clues)), set.id).toEqual(fits);
      expect(unique(set.endings.map((end) => end.pt)), set.id).toBe(true);
      for (const fit of fits) expect(set.endings.filter((end) => end.fit === fit).length, `${set.id} ${fit}`).toBeGreaterThanOrEqual(3);
      if (set.lesson) expect(findLesson(set.lesson), set.id).toBeDefined();
    }
  });
});

describe("memory", () => {
  const deck = decksFor("porto")[0];
  it("deals both sides of each pair, and words due for review first", () => {
    const due = deck.pairs.slice(-2).map((pair) => pair.id);
    for (const seed of SEEDS) {
      const ids = dealMemory(deck.pairs, 4, seed, due).map((card) => card.pair.id + card.side);
      expect(new Set(ids).size).toBe(8);
      for (const id of due) expect(ids).toEqual(expect.arrayContaining([`${id}left`, `${id}right`]));
    }
  });
  it("keeps a miss face up until the next card, and never counts a card twice", () => {
    const cards = dealMemory(deck.pairs, 4, 5);
    const partner = cards.findLastIndex((card) => card.pair === cards[0].pair);
    const other = cards.findIndex((card) => card.pair !== cards[0].pair);
    const one = flipCard(NEW_MEMORY, cards, 0);
    expect(flipCard(one, cards, 0)).toBe(one);
    const miss = flipCard(one, cards, other);
    expect(miss).toMatchObject({ up: [0, other], turns: 1 });
    expect(miss.missed).toHaveLength(2);
    const again = flipCard(miss, cards, 0);
    expect(again.up).toEqual([0]);
    const hit = flipCard(again, cards, partner);
    expect(hit).toMatchObject({ up: [], turns: 2, matched: [cards[0].pair.id] });
    expect(flipCard(hit, cards, 0)).toBe(hit);
    expect(flipCard(hit, cards, 99)).toBe(hit);
  });
});

describe("word pairs", () => {
  it("covers the whole deck in even rounds that don't line up", () => {
    for (const deck of decksFor("algarve")) {
      for (const seed of SEEDS.slice(0, 10)) {
        const rounds = buildPairRounds(deck.pairs, seed);
        expect(rounds.flatMap((round) => round.left.map((pair) => pair.id)).sort()).toEqual(deck.pairs.map((pair) => pair.id).sort());
        for (const { left, right } of rounds) {
          expect(left.length).toBeGreaterThanOrEqual(3);
          expect(left.length).toBeLessThanOrEqual(5);
          expect(new Set(right)).toEqual(new Set(left));
          expect(right).not.toEqual(left);
        }
      }
    }
  });
  it("takes either side first, lets go of a tile, and marks half after a clue", () => {
    const picked = pickTile(NEW_PAIRS, "right", "a");
    expect(pickTile(picked, "right", "a").picked).toBeNull();
    expect(pickTile(picked, "right", "b").picked).toEqual({ side: "right", id: "b" });
    const miss = pickTile(picked, "left", "b");
    expect(miss).toMatchObject({ picked: null, misses: { b: 1 }, last: { left: "b", right: "a", fits: false } });
    expect(forgotten(miss.misses)).toEqual([]);
    const hit = pickTile(pickTile(miss, "left", "b"), "right", "b");
    expect(hit.matched).toEqual(["b"]);
    expect(pairScores(hit)).toEqual([0.5]);
    expect(pickTile(hit, "left", "b")).toBe(hit);
    expect(forgotten({ a: 1, b: 2 })).toEqual(["b"]);
  });
});

describe("dominoes", () => {
  it("always leaves a tile that joins and one that doesn't, to the end of the line", () => {
    for (const set of DOMINO_SETS) for (const seed of SEEDS) {
      let table = dealDominoes(set, seed);
      while (!isDone(set, table)) {
        expect(table.hand).toHaveLength(HAND_SIZE);
        expect(new Set(table.hand.map((tile) => tile.id)).size).toBe(HAND_SIZE);
        expect(new Set(table.hand.map((tile) => tile.left.pt)).size).toBe(HAND_SIZE);
        const fits = table.hand.filter((tile) => joins(table, tile));
        const wrong = table.hand.find((tile) => !joins(table, tile));
        expect(fits.length).toBeGreaterThan(0);
        expect(wrong, `${set.id} ${seed}`).toBeDefined();
        expect(layDomino(set, table, wrong!.id)).toBe(table);
        table = layDomino(set, table, fits[0].id);
        expect(table.open).toBe(fits[0].right);
      }
      expect(table.line).toHaveLength(DOMINO_JOINS);
      expect(layDomino(set, table, table.hand[0].id)).toBe(table);
    }
  });
  it("builds each sentence in one order only, and never takes the extra tiles", () => {
    for (const chain of SENTENCE_CHAINS) {
      let table = dealDominoes(chain, 3);
      expect(table.hand).toHaveLength(chain.links.length + chain.extras.length);
      while (!isDone(chain, table)) {
        const fits = table.hand.filter((tile) => joins(table, tile));
        expect(fits).toHaveLength(1);
        table = layDomino(chain, table, fits[0].id);
      }
      expect([chain.starter, ...table.line.map((tile) => tile.right.pt)].join(" ")).toBe(chainSentence(chain));
      expect(table.hand).toHaveLength(chain.extras.length);
    }
  });
  it("deals the same game for the same seed", () => {
    expect(dealDominoes(DOMINO_SETS[0], 8)).toEqual(dealDominoes(DOMINO_SETS[0], 8));
  });
});
