import type { MatchDetail } from "@/lib/db/repo";
import { viewOf } from "./engine";

/** What a player's browser may know about a match. The saved state holds the answers, so it stops here. */
export function presentMatch({ match, state, entrants }: MatchDetail, now = Date.now()) {
  return {
    id: match.id, game: match.game, settings: match.settings, size: match.size, ranked: match.ranked, code: match.code,
    closesAt: match.closesAt.toISOString(), over: match.settledAt !== null || match.closesAt.getTime() <= now,
    view: state ? viewOf(state, now) : null, entrants,
  };
}
export type MatchView = ReturnType<typeof presentMatch>;
