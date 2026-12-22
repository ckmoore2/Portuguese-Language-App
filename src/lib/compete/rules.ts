/** Points, streaks, ratings, leagues and pledges as plain functions: no database, no clock of their own. */

/**
 * Equal effort, equal points. 60 points is 15 typed words, 10 spoken rounds (about 5 minutes) or
 * 20 reading and listening rounds (about 10 minutes). These ratios are a product choice.
 */
export const POINTS = { card: 4, speaking: 6, reading: 3 } as const;
export type Effort = keyof typeof POINTS;
export const DAILY_GOAL = 60;
/** Practice results come from the browser, so one day can only be worth so much. */
export const DAILY_CAP = 300;

export const DAY_MS = 86_400_000;

export function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}
/** The calendar day where the learner is, as YYYY-MM-DD. */
export function dayIn(zone: string, now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
/** Monday of the week a day falls in. */
export function weekOf(day: string): string {
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay();
  return addDays(day, -((weekday + 6) % 7));
}

/** Days in a row up to today. Today still being open doesn't break it. */
export function streak(days: ReadonlySet<string>, today: string): number {
  let day = days.has(today) ? today : addDays(today, -1);
  let length = 0;
  while (days.has(day)) {
    length++;
    day = addDays(day, -1);
  }
  return length;
}
export function longestStreak(days: ReadonlySet<string>): number {
  let best = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue;
    let length = 1;
    while (days.has(addDays(day, length))) length++;
    best = Math.max(best, length);
  }
  return best;
}

export interface Entrant {
  userId: string;
  rating: number;
  score: number;
  /** Milliseconds from start to finish. Breaks ties. */
  ms: number;
  finished: boolean;
}

/** Negative when `a` did better. Zero is a draw. */
export function compareEntrants(a: Entrant, b: Entrant): number {
  if (a.finished !== b.finished) return a.finished ? -1 : 1;
  if (!a.finished) return 0;
  return b.score - a.score || a.ms - b.ms;
}

export const START_RATING = 1000;
const K = 32;
/** Elo. In a group, each player's change is the average over everyone they faced. */
export function ratingChanges(players: readonly Entrant[]): Map<string, number> {
  return new Map(
    players.map((me) => {
      const rivals = players.filter((other) => other !== me);
      const sum = rivals.reduce((total, rival) => {
        const order = compareEntrants(me, rival);
        const actual = order < 0 ? 1 : order > 0 ? 0 : 0.5;
        const expected = 1 / (1 + 10 ** ((rival.rating - me.rating) / 400));
        return total + actual - expected;
      }, 0);
      return [me.userId, rivals.length ? Math.round((K * sum) / rivals.length) : 0];
    }),
  );
}
/** 1 for the best. Ties share a place. */
export function placeOf(me: Entrant, players: readonly Entrant[]): number {
  return 1 + players.filter((other) => compareEntrants(other, me) < 0).length;
}

export const TIERS = ["Bronze", "Silver", "Gold"] as const;
/** First place earns 30, last earns 5, the rest fall evenly between. Not finishing earns nothing. */
export function leaguePoints(place: number, players: number, finished: boolean): number {
  if (!finished) return 0;
  return players < 2 ? 0 : Math.round(30 - (25 * (place - 1)) / (players - 1));
}
/** Top fifth goes up, bottom fifth goes down once there are at least five players. */
export function nextTier(tier: number, place: number, players: number, points: number): number {
  const edge = Math.max(1, Math.floor(players / 5));
  if (players >= 2 && points > 0 && place <= edge) return Math.min(TIERS.length - 1, tier + 1);
  if (players >= 5 && place > players - edge) return Math.max(0, tier - 1);
  return tier;
}

export const START_COINS = 100;
export const BADGE_COINS = 20;
export const STAKES = [10, 25, 50] as const;
export const PLEDGE_DAYS = [7, 30] as const;
export interface PledgeResult {
  id: string;
  stake: number;
  kept: boolean;
}
/** Everyone who kept their goal gets their stake back plus a share of the missed stakes, by size of stake. */
export function splitPot(pledges: readonly PledgeResult[]): Map<string, number> {
  const kept = pledges.filter((p) => p.kept);
  const staked = kept.reduce((sum, p) => sum + p.stake, 0);
  const lost = pledges.filter((p) => !p.kept).reduce((sum, p) => sum + p.stake, 0);
  // Rounding down can leave a few coins unpaid; it can never create any.
  return new Map(pledges.map((p) => [p.id, p.kept ? p.stake + Math.floor((lost * p.stake) / staked) : 0]));
}

export interface PodMemberDays {
  joinedDay: string;
  /** Today where this member is. */
  today: string;
  goalDays: ReadonlySet<string>;
}
/**
 * Days in a row when everyone in the pod met the goal. Needs two people. A day stays open until it has
 * ended for every member, so someone further west doesn't break the streak while they can still practice.
 * The day a member joins can help the pod but never count against it.
 */
export function podStreak(members: readonly PodMemberDays[]): number {
  if (members.length < 2) return 0;
  let day = members.map((member) => member.today).sort().at(-1)!;
  for (let length = 0; ; day = addDays(day, -1)) {
    const present = members.filter((member) => member.joinedDay < day || (member.joinedDay === day && member.goalDays.has(day)));
    const missing = present.filter((member) => !member.goalDays.has(day));
    if (missing.some((member) => member.today > day)) return length;
    if (missing.length > 0) continue; // still open for them
    if (present.length < 2) return length;
    length++;
  }
}
/** Games earn effort by playing time, at the same rate as reading: 60 points for 10 minutes. */
export const playPoints = (ms: number, right: number): number => (right > 0 ? Math.min(30, Math.max(1, Math.round((ms / 60_000) * 6))) : 0);
