import { itemsForRegion } from "@/lib/content/missions";
import type { Region } from "@/lib/domain";
import type { ActivityKind, Mission, MissionItem } from "./types";

export interface Round {
  id: string;
  objectiveId: string;
  kind: ActivityKind;
  targetIds: string[];
  optionIds: string[];
  /** Full Portuguese for this round: a single item, or the whole sentence. */
  pt: string;
  /** What to send to speech synthesis. */
  spoken: string;
  en: string;
}

export interface BuildOptions {
  region: Region;
  seed: number;
  /** 1 (little help) to 5 (most help). */
  scaffolding: number;
  /** Item ids the learner has missed lately. They are asked first. */
  weakItemIds?: readonly string[];
}

/** Small seeded generator (mulberry32) so a session can be replayed in tests and survive a reload. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function joinList(parts: string[], and: string): string {
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} ${and} ${parts[parts.length - 1]}`;
}

export function composeOrder(mission: Mission, items: readonly MissionItem[]) {
  const { ptIntro, ptClose, enIntro, enClose } = mission.order;
  return {
    pt: `${ptIntro} ${joinList(items.map((i) => i.phrase), "e")}${ptClose}`,
    spoken: `${ptIntro} ${joinList(items.map((i) => i.spoken ?? i.phrase), "e")}${ptClose}`,
    en: `${enIntro} ${joinList(items.map((i) => i.en), "and")}${enClose}`,
  };
}

const ORDER_KINDS: ReadonlySet<ActivityKind> = new Set(["read_order", "say_order", "hear_order"]);
export const isOrder = (kind: ActivityKind) => ORDER_KINDS.has(kind);
export const isSpoken = (kind: ActivityKind) => kind === "say_item" || kind === "say_order";

export function buildRounds(mission: Mission, options: BuildOptions): Round[] {
  const random = seededRandom(options.seed);
  const pool = itemsForRegion(mission, options.region);
  const weak = new Set(options.weakItemIds);
  // Weak items lead the queue; the rest follow in random order.
  const queue = shuffle(pool, random).sort((a, b) => Number(weak.has(b.id)) - Number(weak.has(a.id)));
  let cursor = 0;
  const take = (count: number) => {
    const taken: MissionItem[] = [];
    while (taken.length < count) taken.push(queue[cursor++ % queue.length]);
    return taken;
  };

  const orderSize = options.scaffolding >= 4 ? 2 : 3;
  const optionCount = options.scaffolding >= 4 ? 4 : 6;

  return mission.objectives.flatMap((objective) =>
    objective.activities.flatMap(({ kind, rounds }) =>
      Array.from({ length: rounds }, (_, n): Round => {
        const targets = take(isOrder(kind) ? orderSize : 1);
        const text = isOrder(kind)
          ? composeOrder(mission, targets)
          : { pt: targets[0].phrase, spoken: targets[0].spoken ?? targets[0].phrase, en: targets[0].en };
        const distractors = shuffle(pool.filter((item) => !targets.includes(item)), random);
        const size = Math.min(pool.length, isOrder(kind) ? Math.max(6, optionCount) : optionCount);
        const optionItems = shuffle([...targets, ...distractors.slice(0, size - targets.length)], random);
        return {
          id: `${kind}-${n}`,
          objectiveId: objective.id,
          kind,
          targetIds: targets.map((item) => item.id),
          optionIds: optionItems.map((item) => item.id),
          ...text,
        };
      }),
    ),
  );
}

export function isCorrectSelection(round: Pick<Round, "targetIds">, selected: readonly string[]): boolean {
  return selected.length === round.targetIds.length && round.targetIds.every((id) => selected.includes(id));
}

/** Full credit first try, half after one miss, none after that. */
export function scoreForMisses(misses: number): number {
  return misses === 0 ? 1 : misses === 1 ? 0.5 : 0;
}

/** Self-rated and skipped speaking rounds carry a null score and stay out of the average. */
export function accuracy(scores: ReadonlyArray<number | null>): number | null {
  const graded = scores.filter((score): score is number => score !== null);
  return graded.length ? graded.reduce((sum, score) => sum + score, 0) / graded.length : null;
}
