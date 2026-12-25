import { beforeAll, describe, expect, it, vi } from "vitest";
import { BANK } from "@/lib/content/bank";
import { DOMINO_SETS } from "@/lib/content/tiles";
import { MISSIONS } from "@/lib/content/missions";
import { connectLocal, type Db } from "@/lib/db/client";
import { bankCards, dueCards, exportLearner, gradeCards, keptItemIds, recentFriction, saveOnboarding } from "@/lib/db/repo";

const ANA = "00000000-0000-4000-8000-0000000000a1";
let user: string | null = ANA;
let db: Db;
vi.mock("@/lib/auth", () => ({ getUserId: async () => user }));
vi.mock("@/lib/db/client", async (original) => ({ ...(await original<typeof import("@/lib/db/client")>()), getDb: async () => db }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`redirect ${to}`); } }));
const { saveTileResult } = await import("@/app/actions");

const later = new Date(Date.now() + 5 * 86_400_000);
const [known, unmet] = Object.values(MISSIONS)[0].items.map((item) => item.id);

describe("saving misses from the tile games", () => {
  beforeAll(async () => {
    db = await connectLocal();
    await saveOnboarding(db, ANA, { region: "porto", cefr: "A0", timeline: "exploring", style: "examples", goalFacts: [] });
    await gradeCards(db, ANA, new Map([[known, true]]));
  });

  it("brings back a known mission word, and ignores unmet and made-up ones", async () => {
    const ease = async () => (await exportLearner(db, ANA)).reviews.find((card) => card.itemId === known)!.ease;
    const before = await ease();
    await saveTileResult({ game: "pairs", itemIds: [known, unmet, "opposite:caro", "nonsense"] });
    expect(await ease()).toBeLessThan(before);
    expect(await dueCards(db, ANA, 50, later)).toEqual([known]);
  });
  it("notes the lesson behind a missed domino pattern", async () => {
    const set = DOMINO_SETS.find((entry) => entry.lesson)!;
    await saveTileResult({ game: "dominoes", setId: set.id });
    expect(JSON.stringify(await recentFriction(db, ANA))).toContain(set.lesson);
  });
  it("schedules bank words from every result, in a queue of their own", async () => {
    const [hit, miss, seen] = BANK[0].entries.map((entry) => entry.id);
    await saveTileResult({ game: "bank", results: [{ id: hit, recall: true }, { id: miss, recall: false }, { id: seen, recall: "seen" }, { id: "bank:made_up", recall: true }, { id: unmet, recall: true }] });
    const cards = await bankCards(db, ANA);
    expect(cards.map((card) => card.itemId).sort()).toEqual([hit, miss, seen].sort());
    expect(cards.every((card) => card.intervalDays === 1)).toBe(true);
    expect(await dueCards(db, ANA, 50, later)).toEqual([known]);
    expect(await keptItemIds(db, ANA, 0)).toEqual([known]);
  });
  it("refuses unknown sets, sets without a lesson, oversized lists and visitors", async () => {
    const plain = DOMINO_SETS.find((entry) => !entry.lesson)!;
    await expect(saveTileResult({ game: "dominoes", setId: "nope" })).rejects.toThrow("Unknown domino set");
    await expect(saveTileResult({ game: "dominoes", setId: plain.id })).rejects.toThrow("Unknown domino set");
    await expect(saveTileResult({ game: "pairs", itemIds: Array(21).fill(known) })).rejects.toThrow();
    user = null;
    await expect(saveTileResult({ game: "pairs", itemIds: [known] })).rejects.toThrow("redirect /login");
    user = ANA;
  });
});
