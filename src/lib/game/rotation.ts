import { BANK_LEVELS, type BankEntry, type BankKind, type BankLevel, type BankPack } from "@/lib/content/bank";
import { CEFR_LEVELS, type CefrLevel } from "@/lib/domain";
import { seededRandom, shuffle } from "./engine";

/** Decides which bank words and sentences come up next. Plain functions: same inputs, same deals. */

export interface BankCard {
  itemId: string;
  intervalDays: number;
  dueAt: Date;
}

export const DEAL_SIZE = 8;
/** Room kept for new entries in each deal. They get more of it only when too few are due. */
export const NEW_PER_DEAL = 3;
/** A gap of three days or more means it was right on at least two different days. */
export const STUCK_DAYS = 3;
/** Share of a level that has to stick before the next one opens. */
export const LEVEL_UP = 0.6;

const START: Record<CefrLevel, number> = { A0: 0, A1: 0, A2: 1, B1: 2, B2: 2 };

export interface BankStage {
  level: BankLevel;
  /** How much of `level` has stuck. */
  stuck: number;
  total: number;
  /** Tiles that belong nowhere, added to each round of word pairs. */
  extras: number;
}

/**
 * Starts at the learner's own level and moves up as words stick. A level stays open once something from it has been
 * saved, and the newest pack below it never closes it.
 */
export function bankStage(packs: readonly BankPack[], cards: readonly BankCard[], cefr: CefrLevel): BankStage {
  const sticking = new Set(cards.filter((card) => card.intervalDays >= STUCK_DAYS).map((card) => card.itemId));
  const at = (index: number) => packs.filter((pack) => pack.level === BANK_LEVELS[index]).flatMap((pack) => pack.entries);
  const stuckAt = (index: number) => at(index).filter((entry) => sticking.has(entry.id)).length;
  let index = START[cefr];
  // Having met anything above a level means it was open before, so a new pack below doesn't close it again.
  const met = new Set(cards.map((card) => card.itemId));
  /** Counted with everything at the level, or without the pack that arrived last. */
  const enough = (i: number) => {
    const level = packs.filter((pack) => pack.level === BANK_LEVELS[i]);
    const days = level.map((pack) => pack.from).sort();
    const latest = days.at(-1);
    const settled = days[0] === latest ? level : level.filter((pack) => pack.from !== latest);
    return [level, settled].some((list) => {
      const entries = list.flatMap((pack) => pack.entries);
      return entries.filter((entry) => sticking.has(entry.id)).length >= entries.length * LEVEL_UP;
    });
  };
  while (index < BANK_LEVELS.length - 1 && (at(index + 1).some((entry) => met.has(entry.id)) || enough(index))) index++;
  const stuck = stuckAt(index);
  const total = at(index).length;
  return { level: BANK_LEVELS[index], stuck, total, extras: stuck >= total * LEVEL_UP ? 2 : stuck >= total * 0.3 ? 1 : 0 };
}

/**
 * Every open entry of one kind, split into deals. Each deal takes entries due for review first (the most overdue
 * leading) with a few new ones, a sample of the newest release followed by a shuffle across eligible topics. Entries that aren't due yet only fill
 * the gaps when everything has been met.
 */
export function rotate(packs: readonly BankPack[], cards: readonly BankCard[], level: BankLevel, kind: BankKind, now: Date, seed: number): BankEntry[][] {
  const random = seededRandom(seed);
  const top = BANK_LEVELS.indexOf(level);
  const open = packs.filter((pack) => pack.kind === kind && BANK_LEVELS.indexOf(pack.level) <= top);
  const byId = new Map(cards.map((card) => [card.itemId, card]));
  const known = open.flatMap((pack) => pack.entries).filter((entry) => byId.has(entry.id))
    .sort((a, b) => byId.get(a.id)!.dueAt.getTime() - byId.get(b.id)!.dueAt.getTime());
  const due = known.filter((entry) => byId.get(entry.id)!.dueAt <= now);
  const later = known.filter((entry) => byId.get(entry.id)!.dueAt > now);
  // Keep room for the latest release without pinning the whole board to one pack.
  const newest = open.map(pack => pack.from).sort().at(-1);
  const unseen = open.flatMap(pack => pack.entries.filter(entry => !byId.has(entry.id)));
  const featured = shuffle(open.filter(pack => pack.from === newest)
    .flatMap(pack => pack.entries.filter(entry => !byId.has(entry.id))), random).slice(0, NEW_PER_DEAL);
  const fresh = [...featured, ...shuffle(unseen.filter(entry => !featured.includes(entry)), random)];

  const deals: BankEntry[][] = [];
  while (due.length + fresh.length + later.length > 0) {
    const deal = due.splice(0, DEAL_SIZE - Math.min(NEW_PER_DEAL, fresh.length));
    deal.push(...fresh.splice(0, NEW_PER_DEAL));
    for (const rest of [due, fresh, later]) deal.push(...rest.splice(0, DEAL_SIZE - deal.length));
    deals.push(shuffle(deal, random));
  }
  // A last deal that's too small for a board borrows from the first.
  const last = deals.at(-1);
  if (deals.length > 1 && last && last.length < DEAL_SIZE) last.push(...deals[0].slice(0, DEAL_SIZE - last.length));
  return deals;
}

const DAY_MS = 86_400_000;

/** A different domino pattern each day, from those at or below the learner's level. */
export function dominoOfTheDay(sets: ReadonlyArray<{ id: string; level: CefrLevel }>, cefr: CefrLevel, now: Date): string {
  const level = Math.max(CEFR_LEVELS.indexOf(cefr), CEFR_LEVELS.indexOf("A1"));
  const open = sets.filter((set) => CEFR_LEVELS.indexOf(set.level) <= level);
  return open[Math.floor(now.getTime() / DAY_MS) % open.length].id;
}
