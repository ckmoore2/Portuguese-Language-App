import { describe, expect, it } from "vitest";
import { BANK, BANK_PREFIX, findBankEntry, lisbonDay, openPacks, type BankPack } from "@/lib/content/bank";
import { MISSIONS } from "@/lib/content/missions";
import { PICTURES } from "@/lib/content/pictures";
import { DOMINO_SETS, WORD_DECKS } from "@/lib/content/tiles";
import { bankStage, DEAL_SIZE, dominoOfTheDay, NEW_PER_DEAL, rotate, type BankCard } from "@/lib/game/rotation";
import { buildPairRounds } from "@/lib/game/tiles";
import { NEW_CARD, schedule, type CardState } from "@/lib/session/srs";
import { findBrazilianForms, normalize } from "@/lib/language/ptpt";

const NOW = new Date("2027-03-01T12:00:00Z");
const DAY = 86_400_000;
const entries = BANK.flatMap((pack) => pack.entries);
const unique = (list: readonly string[]) => new Set(list.map((text) => text.toLowerCase())).size === list.length;
const card = (itemId: string, dueInDays: number, intervalDays = 1): BankCard => ({ itemId, intervalDays, dueAt: new Date(NOW.getTime() + dueInDays * DAY) });
const at = (level: string, kind?: string) => BANK.filter((pack) => pack.level === level && (!kind || pack.kind === kind)).flatMap((pack) => pack.entries);

describe("the bank", () => {
  it("has one clear answer per tile, and repeats nothing", () => {
    for (const side of ["id", "left", "right", "en"] as const) {
      for (const kind of ["words", "sentences"]) expect(unique(entries.filter((entry) => entry.kind === kind).map((entry) => entry[side])), `${kind} ${side}`).toBe(true);
    }
    expect(unique(entries.map((entry) => entry.id))).toBe(true);
    for (const entry of entries) {
      expect(entry.id.startsWith(BANK_PREFIX), entry.id).toBe(true);
      expect(entry.id.length, entry.id).toBeLessThanOrEqual(80);
      expect(entry.clue, entry.id).toBeTruthy();
      expect(findBankEntry(entry.id)).toBe(entry);
      if (entry.checkedAt) expect(entry.checkedAt).toMatch(/^https:\/\/(www\.infopedia\.pt|dicionario\.priberam\.org)\//);
    }
  });
  it("gives every entry its own picture, and has no pictures left over", () => {
    expect(entries.filter((entry) => !entry.icon).map((entry) => entry.id)).toEqual([]);
    for (const kind of ["words", "sentences"]) {
      const icons = entries.filter((entry) => entry.kind === kind).map((entry) => entry.icon!);
      expect(icons.filter((icon, i) => icons.indexOf(icon) !== i), kind).toEqual([]);
    }
    const known = new Set([...entries, ...WORD_DECKS.flatMap((deck) => deck.pairs)].map((entry) => entry.id));
    expect(Object.keys(PICTURES).filter((id) => !known.has(id))).toEqual([]);
  });
  it("teaches words the missions don't", () => {
    const taught = new Set(Object.values(MISSIONS).flatMap((mission) => mission.items.map((item) => normalize(item.phrase))));
    expect(entries.filter((entry) => taught.has(normalize(entry.left))).map((entry) => entry.left)).toEqual([]);
  });
  it("uses European Portuguese", () => {
    expect(entries.flatMap((entry) => findBrazilianForms(entry.spoken))).toEqual([]);
  });
  it("fills every pack, with real dates", () => {
    expect(unique(BANK.map((pack) => pack.id))).toBe(true);
    for (const pack of BANK) {
      expect(pack.entries.length, pack.id).toBeGreaterThanOrEqual(DEAL_SIZE);
      expect(new Date(`${pack.from}T00:00:00Z`).toISOString().slice(0, 10)).toBe(pack.from);
    }
  });
  it("has words and sentences for a beginner from the first day", () => {
    const first = openPacks(new Date("2026-12-23T12:00:00Z")).filter((pack) => pack.level === "A1");
    expect(new Set(first.map((pack) => pack.kind))).toEqual(new Set(["words", "sentences"]));
  });
  it("opens packs on their day in Lisbon, newest first", () => {
    expect(lisbonDay(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
    const ids = (iso: string) => openPacks(new Date(iso)).map((pack) => pack.id);
    expect(ids("2026-12-27T23:59:00Z")).not.toContain("furniture");
    expect(ids("2026-12-28T00:00:00Z")[0]).toBe("furniture");
    expect(ids("2026-12-28T00:00:00Z")).not.toContain("phone");
  });
});

describe("rotation", () => {
  const packs = openPacks(NOW);
  it("deals every open entry of the kind once, in full boards", () => {
    for (const seed of [1, 2, 3]) {
      const deals = rotate(packs, [], "A2", "words", NOW, seed);
      expect(new Set(deals.flat())).toEqual(new Set([...at("A1", "words"), ...at("A2", "words")]));
      for (const deal of deals) {
        expect(deal).toHaveLength(DEAL_SIZE);
        expect(new Set(deal).size).toBe(DEAL_SIZE);
      }
    }
  });
  it("puts overdue words first, adds a few new ones, and leaves recent ones for later", () => {
    const list = at("A1", "words");
    const due = list.slice(0, 6), recent = list.slice(6, 12);
    const cards = [...due.map((entry, i) => card(entry.id, -i - 1)), ...recent.map((entry) => card(entry.id, 5))];
    const [first] = rotate(packs, cards, "A1", "words", NOW, 4);
    expect(first.filter((entry) => due.includes(entry))).toHaveLength(DEAL_SIZE - NEW_PER_DEAL);
    expect(first).not.toContain(due[0]); // the least overdue waits for the next deal
    expect(first.filter((entry) => recent.includes(entry))).toEqual([]);
  });
  it("moves on to words not met yet before repeating ones just played", () => {
    const played = at("A1", "words").slice(0, DEAL_SIZE).map((entry) => card(entry.id, 1));
    const [first] = rotate(packs, played, "A1", "words", NOW, 4);
    expect(first.filter((entry) => played.some((old) => old.itemId === entry.id))).toEqual([]);
  });
  it("still fills a board when nothing is due and everything has been met", () => {
    const cards = at("A1", "words").map((entry, i) => card(entry.id, i + 1));
    const [first] = rotate(packs, cards, "A1", "words", NOW, 4);
    expect(new Set(first)).toEqual(new Set(at("A1", "words").slice(0, DEAL_SIZE)));
  });
  it("starts at the learner's level, moves up as words stick, and stays up", () => {
    const stuck = (share: number) => at("A1").slice(0, Math.ceil(at("A1").length * share)).map((entry) => card(entry.id, 3, 3));
    expect(bankStage(packs, [], "A0")).toMatchObject({ level: "A1", stuck: 0, extras: 0 });
    expect(bankStage(packs, [], "A2").level).toBe("A2");
    expect(bankStage(packs, [], "B2").level).toBe("B1");
    expect(bankStage(packs, stuck(0.35), "A1")).toMatchObject({ level: "A1", extras: 1 });
    expect(bankStage(packs, stuck(0.6), "A1")).toMatchObject({ level: "A2", stuck: 0, extras: 0 });
    // Words met once don't count, and a level that was open doesn't close when a new pack arrives below it
    expect(bankStage(packs, at("A1").map((entry) => card(entry.id, 1, 1)), "A1").level).toBe("A1");
    expect(bankStage(packs, [card(at("A2")[0].id, 1)], "A1").level).toBe("A2");
    const all = [...at("A1"), ...at("A2"), ...at("B1")].map((entry) => card(entry.id, 3, 3));
    expect(bankStage(packs, all, "A1")).toMatchObject({ level: "B1", extras: 2 });
  });
  it("keeps a level open when a new pack arrives below it, even with nothing from that level saved", () => {
    const before = openPacks(new Date("2026-12-27T12:00:00Z")), after = openPacks(new Date("2026-12-28T12:00:00Z"));
    const early = before.filter((pack) => pack.level === "A1").flatMap((pack) => pack.entries);
    const cards = early.slice(0, Math.ceil(early.length * 0.6)).map((entry) => card(entry.id, 3, 3));
    expect(bankStage(before, cards, "A1").level).toBe("A2");
    expect(bankStage(after, cards, "A1").level).toBe("A2");
  });
  it("doesn't get stuck on the same words when someone only plays memory", () => {
    const cards = new Map<string, CardState & { dueAt: Date }>();
    const boards: string[] = [];
    // Allow the full growing bank to be introduced, then check a complete review cycle.
    const size = at("A1", "words").length;
    const cycle = Math.ceil(size / DEAL_SIZE);
    const days = Math.ceil(size / NEW_PER_DEAL) + cycle * 2;
    for (let day = 0; day < days; day++) {
      const now = new Date(NOW.getTime() + day * DAY + day * 1000);
      const [deal] = rotate(packs, [...cards].map(([itemId, state]) => ({ itemId, ...state })), "A1", "words", now, day);
      for (const { id } of deal) cards.set(id, schedule(cards.get(id) ?? NEW_CARD, "seen", now));
      boards.push(deal.map((entry) => entry.id).sort().join());
      expect(boards[day], `day ${day}`).not.toBe(boards[day - 1]);
    }
    expect(cards.size).toBe(at("A1", "words").length);
    // Every word keeps coming round, not just a few
    const recent = new Set(boards.slice(-cycle).flatMap((board) => board.split(",")));
    expect(recent.size).toBe(at("A1", "words").length);
  });
  it("adds tiles that belong nowhere, without repeating one or matching a real pair", () => {
    const pool = at("A1", "words");
    const pairs = pool.slice(0, DEAL_SIZE);
    for (const seed of [1, 5, 9]) for (const { left, right } of buildPairRounds(pairs, seed, [], { perRound: 2, pool })) {
      expect(right).toHaveLength(left.length + 2);
      expect(new Set(right).size).toBe(right.length);
      expect(right.filter((pair) => !left.includes(pair) && pairs.some((real) => real.id === pair.id))).toEqual([]);
    }
  });
  it("starts dominoes on a different pattern each day, within the learner's level", () => {
    const week = Array.from({ length: 7 }, (_, i) => dominoOfTheDay(DOMINO_SETS, "A0", new Date(NOW.getTime() + i * DAY)));
    expect(new Set(week).size).toBeGreaterThan(3);
    for (const id of week) expect(DOMINO_SETS.find((set) => set.id === id)?.level).toBe("A1");
  });
  it("copes with an empty bank", () => {
    const none: BankPack[] = [];
    expect(rotate(none, [], "A1", "words", NOW, 1)).toEqual([]);
  });
});
