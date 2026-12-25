/**
 * Spaced recall. A deliberately small SM-2 variant: miss = see it tomorrow, hit = wait longer.
 * A hit before the card is due changes nothing: getting a word right twice in one sitting shows it is
 * fresh, not that it has stuck. Neither does picking it from a list, which can be a lucky guess.
 */
/** "seen" is for a word that came up without being tested. A due one steps aside until tomorrow, and nothing else changes. */
export type Recall = boolean | "recognized" | "seen";

export interface CardState {
  intervalDays: number;
  ease: number;
  dueAt?: Date;
}

export const NEW_CARD: CardState = { intervalDays: 0, ease: 2.3 };
const DAY_MS = 86_400_000;

export function schedule(card: CardState, recall: Recall, now: Date): CardState & { dueAt: Date } {
  const remembered = recall !== false;
  if (recall === "seen" && card.dueAt) return { intervalDays: card.intervalDays, ease: card.ease, dueAt: card.dueAt > now ? card.dueAt : new Date(now.getTime() + DAY_MS) };
  if (remembered && card.dueAt && (recall === "recognized" || card.dueAt > now)) return { intervalDays: card.intervalDays, ease: card.ease, dueAt: card.dueAt };
  const ease = Math.min(2.8, Math.max(1.3, card.ease + (remembered ? 0.05 : -0.2)));
  const intervalDays = !remembered
    ? 1
    : card.intervalDays === 0
      ? 1
      : card.intervalDays === 1
        ? 3
        : Math.min(180, Math.round(card.intervalDays * ease));
  return { intervalDays, ease, dueAt: new Date(now.getTime() + intervalDays * DAY_MS) };
}
