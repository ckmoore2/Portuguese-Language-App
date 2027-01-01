import { expect, it } from "vitest";
import { addEntry, personalPairs, vocabulary, type Entry } from "@/lib/game/personal-tiles";
import { buildPairRounds, dealMemory } from "@/lib/game/tiles";
import { decksFor } from "@/lib/content/tiles";
import { REGIONS } from "@/lib/domain";

const morning: Entry = { pt: " Bom dia ", en: "Good morning", icon: "art_morning" };
it("shares one illustrated phrase between cards, tiles and translation domino halves", () => {
  const items = addEntry([], morning);
  const examples = decksFor(REGIONS[0]).find(deck => deck.id === "illustrated")!;
  const pairs = personalPairs(items, examples.pairs);
  expect(pairs).toHaveLength(8);
  expect(pairs[0]).toMatchObject({ left: "Bom dia", right: "Good morning", icon: "art_morning" });
  const due = [pairs[0].id];
  expect(dealMemory(pairs, 4, 5, due).filter(card => card.pair === pairs[0])).toHaveLength(2);
  const round = buildPairRounds(pairs, 5, due)[0];
  expect(round.left).toContain(pairs[0]);
  expect(round.right).toContain(pairs[0]);
});
it("rejects ambiguous matches, empty text and unrecognized art", () => {
  const items = addEntry([], morning);
  expect(() => addEntry(items, { ...morning, pt: "bom   DIA", en: "Hello" })).toThrow();
  expect(() => addEntry(items, { ...morning, pt: "Olá" })).toThrow();
  expect(() => addEntry([], { ...morning, en: " " })).toThrow();
  expect(vocabulary.safeParse([{ ...morning, icon: "invalid" }]).success).toBe(false);
});
