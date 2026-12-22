import type { MatchDetail } from "@/lib/db/repo";
import { viewOf } from "./engine";

export const closingTime = (at: Date, timeZone: string) =>
  at.toLocaleString("en-US", { timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** What a player's browser may know about a match. The saved state holds the answers, so it stops here. */
export function presentMatch({ match, state, zone, entrants }: MatchDetail, now = Date.now()) {
  return {
    id: match.id, game: match.game, settings: match.settings, size: match.size, ranked: match.ranked, code: match.code,
    closes: closingTime(match.closesAt, zone), over: match.settledAt !== null || match.closesAt.getTime() <= now,
    view: state ? viewOf(state, now) : null, entrants,
    /** How many players left the games. Nothing else about them is shown. */
    left: match.leavers.length,
    drawn: [...entrants, ...match.leavers].filter((entrant) => entrant.place === 1).length > 1,
  };
}
export type MatchView = ReturnType<typeof presentMatch>;
