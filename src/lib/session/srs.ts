/** Spaced recall. A deliberately small SM-2 variant: miss = see it tomorrow, hit = wait longer. */
export interface CardState {
  intervalDays: number;
  ease: number;
}

export const NEW_CARD: CardState = { intervalDays: 0, ease: 2.3 };
const DAY_MS = 86_400_000;

export function schedule(card: CardState, remembered: boolean, now: Date): CardState & { dueAt: Date } {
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
