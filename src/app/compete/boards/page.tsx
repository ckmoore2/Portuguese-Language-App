import type { Metadata } from "next";
import Link from "next/link";
import { Leaderboard } from "@/components/compete/parts";
import { dayIn, TIERS, weekOf } from "@/lib/compete/rules";
import { DIFFICULTIES, GAME_INFO, GAMES, type Difficulty, type GameId } from "@/lib/compete/types";
import { effortBoard, gameBoard, getPlayer, leagueBoard, ratingBoard, rollTier, settleMatches } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Leaderboards" };

const TABS = [{ id: "effort", label: "All practice" }, { id: "league", label: "League" }, { id: "rating", label: "Rating" }, ...GAMES.map((game) => ({ id: game, label: GAME_INFO[game].title }))];
const LEVEL_NAMES: Record<Difficulty, string> = { starter: "Starter", steady: "Steady", sharp: "Sharp" };

export default async function BoardsPage({ searchParams }: PageProps<"/compete/boards">) {
  const { db, learner } = await requireLearner();
  const query = await searchParams;
  const tab = TABS.find((entry) => entry.id === query.board)?.id ?? "effort";
  const level = DIFFICULTIES.find((entry) => entry === query.level) ?? "starter";
  if (!(await getPlayer(db, learner.id))) {
    return <section className="space-y-4"><h1>Leaderboards</h1><p>Leaderboards are for people who&apos;ve joined Compete. <Link className="underline" href="/compete">Join first</Link>.</p></section>;
  }
  await settleMatches(db);
  const week = weekOf(dayIn("UTC", new Date()));
  const pill = "border-2 border-input bg-card px-3 py-1.5 aria-[current=page]:border-kiosk aria-[current=page]:bg-kiosk aria-[current=page]:text-white";

  async function board() {
    const me = learner.id;
    if (tab === "effort") return <><p className="max-w-prose">Points from missions, reviews, Compete games and check-ins since Monday. Practice at home is reported by each person&apos;s browser, so treat this one as friendly.</p><Leaderboard rows={await effortBoard(db, me, week)} unit="points" empty="Nobody has points yet this week. A mission or a Compete game gets you on the board." /></>;
    if (tab === "rating") return <><p className="max-w-prose">Everyone starts at 1000. Beating someone rated above you moves it more.</p><Leaderboard rows={await ratingBoard(db, me)} unit="" empty="No ranked matches have finished yet." /></>;
    if (tab === "league") {
      const tier = await rollTier(db, me, week);
      return <><h2>{TIERS[tier]} league</h2><p className="max-w-prose">Ranked sprints earn league points. When a new week starts on Monday, the top fifth of each league moves up. The bottom fifth moves down if at least five people played.</p><Leaderboard rows={await leagueBoard(db, me, week, tier)} unit="points" empty="Nobody in this league has played a ranked match this week." /></>;
    }
    const game = tab as GameId;
    const { directed, title } = GAME_INFO[game];
    return (
      <>
        <p>Best {title} result since Monday. Ties go to whoever got there first.</p>
        {directed && <nav aria-label="Level" className="flex flex-wrap gap-2">{DIFFICULTIES.map((entry) => <Link key={entry} href={`/compete/boards?board=${game}&level=${entry}`} aria-current={entry === level ? "page" : undefined} className={pill}>{LEVEL_NAMES[entry]}</Link>)}</nav>}
        <Leaderboard rows={await gameBoard(db, me, game, directed ? level : null, new Date(`${week}T00:00:00Z`))} unit={game === "board" ? "stops" : "points"} empty="No results yet this week." />
      </>
    );
  }

  return (
    <section className="space-y-6">
      <h1>Leaderboards</h1>
      <nav aria-label="Leaderboard" className="flex flex-wrap gap-2">
        {TABS.map((entry) => <Link key={entry.id} href={`/compete/boards?board=${entry.id}`} aria-current={entry.id === tab ? "page" : undefined} className={pill}>{entry.label}</Link>)}
      </nav>
      {await board()}
    </section>
  );
}
