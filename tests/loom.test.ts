import { expect, it } from "vitest";
import { LOOM, LOOM_CARDS, loomDeck, PASSAGE } from "@/lib/content/loom";
import { findLesson } from "@/lib/content/lessons";
import { connectLocal } from "@/lib/db/client";
import { dueCards, gradeCards, keptItemIds, loomReviews, saveOnboarding } from "@/lib/db/repo";
import { findBrazilianForms } from "@/lib/language/ptpt";

const now = new Date("2026-12-23T12:00:00Z");

it("introduces all 28 cards in four distinct sets when nothing is overdue", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 4; i++) {
    const deck = loomDeck([...seen].map(itemId => ({ itemId, dueAt: new Date(+now + 1000) })), now);
    expect(deck).toHaveLength(7);
    expect(deck.filter(card => card.kind === "particle")).toHaveLength(5);
    deck.forEach(card => seen.add(card.id));
  }
  expect(seen.size).toBe(28);
  expect(LOOM_CARDS).toHaveLength(seen.size);
});

it("puts overdue recall before new words and upcoming reviews last", () => {
  const deck = loomDeck([{ itemId: "loom:de", dueAt: new Date(0) }, { itemId: "loom:na", dueAt: new Date(+now + 1) }], now);
  expect(deck[0].id).toBe("loom:de");
  expect(deck.map(c => c.id)).not.toContain("loom:na");
});

it("uses the standard lesson result and fits the audio service", () => {
  expect(findLesson("loom")).toBe(LOOM);
  expect(LOOM.practice).toHaveLength(4);
  for (const text of [...LOOM_CARDS.map(c => c.pt), PASSAGE.map(l => l.pt).join(" ")]) {
    expect(text.length).toBeLessThanOrEqual(400);
    expect(findBrazilianForms(text)).toEqual([]);
  }
});

it("persists listening reviews without crowding out mission cards", async () => {
  const db = await connectLocal();
  const id = "00000000-0000-4000-8000-00000000000c";
  await saveOnboarding(db, id, { region: "porto", cefr: "A0", timeline: "exploring", style: "examples", goalFacts: [] });
  await gradeCards(db, id, new Map([["loom:na", false], ["loom:se", true], ["mission", true]]), now);
  const tomorrow = new Date(+now + 86400000);
  expect(await dueCards(db, id, 1, tomorrow)).toEqual(["mission"]);
  expect(await keptItemIds(db, id, 1)).toEqual(["mission"]);
  expect(await loomReviews(db, id)).toHaveLength(2);
  await gradeCards(db, id, new Map([["loom:na", false], ["loom:se", true]]), tomorrow);
  const rows = await loomReviews(db, id);
  expect(rows.find(r => r.itemId === "loom:na")!.dueAt.getTime()).toBe(+tomorrow + 86400000);
  expect(rows.find(r => r.itemId === "loom:se")!.dueAt.getTime()).toBe(+tomorrow + 3 * 86400000);
});
