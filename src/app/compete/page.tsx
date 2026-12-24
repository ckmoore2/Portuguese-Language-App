import { randomInt } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { DailyVisit } from "@/components/compete/DailyVisit";
import { JoinForm, MatchCodeForm, MatchForm, PlayerSettings } from "@/components/compete/forms";
import { DailyMeter } from "@/components/compete/parts";
import { isSpeechScored } from "@/lib/audio/stt";
import { hasServerVoice } from "@/lib/audio/tts";
import { suggestNames } from "@/lib/compete/names";
import { closingTime } from "@/lib/compete/present";
import { TIERS } from "@/lib/compete/rules";
import { GAME_INFO } from "@/lib/compete/types";
import { dailySummary, getPlayer, myMatches, settleMatches } from "@/lib/db/repo";
import { isLocalMode } from "@/lib/config";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Compete" };

export default async function CompetePage() {
  await connection();
  const { db, learner } = await requireLearner();
  const player = await getPlayer(db, learner.id);
  if (!player) {
    return (
      <section className="space-y-6">
        <h1>Compete</h1>
        <Link href="/games" className="block underline">Practice on your own with card and tile games</Link>
        <p className="max-w-prose">Play quick games against other learners, climb a weekly league, or keep a streak going with friends. Joining is optional, and the rest of the app works without it.</p>
        <p className="max-w-prose">Other players see this name, your scores and nothing else. There&apos;s no chat, only a few ready-made phrases.</p>
        <JoinForm names={suggestNames(() => randomInt(1_000_000) / 1_000_000)} />
      </section>
    );
  }
  await settleMatches(db);
  const [today, games] = await Promise.all([dailySummary(db, learner.id), myMatches(db, learner.id)]);
  return (
    <div className="space-y-14">
      <section className="space-y-4">
        <h1>Compete</h1>
        <Link href="/games" className="block underline">Practice on your own with card and tile games</Link>
        <DailyVisit />
        <p>You&apos;re <strong lang="pt-PT">{player.name}</strong>. Rating {player.rating}, {TIERS[player.tier]} league.</p>
        <DailyMeter points={today.points} streak={today.streak} />
        <details className="max-w-prose"><summary className="cursor-pointer underline">How points work</summary><p className="mt-2">Missions, word reviews, the games here and voice check-ins all earn points. About 5 minutes of speaking, 10 minutes of reading and listening, or 15 typed words come to roughly 60. Speaking counts when you rate yourself too, but not when you skip it. Lessons, stories, the solo card and tile games and tutor chats don&apos;t earn points. One day tops out at 300.</p></details>
      </section>
      <section className="space-y-5">
        <h2>Start a match</h2>
        {isLocalMode() && <p className="max-w-prose border-l-4 border-sun bg-card px-4 py-3">This copy of the app has one built-in learner, so nobody can join your matches. Choose “On my own” to try the games.</p>}
        <MatchForm speech={isSpeechScored()} serverVoice={hasServerVoice()} />
        <MatchCodeForm />
      </section>
      <section className="space-y-4">
        <h2>Your matches</h2>
        {games.length === 0 ? <p>Nothing yet. Your first one will show up here.</p> : (
          <ul className="divide-y border-y">
            {games.map((game) => (
              <li key={game.id} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
                <Link href={`/compete/match/${game.id}`} className="font-semibold underline underline-offset-4">{GAME_INFO[game.game].title}</Link>
                <span>{game.size === 1 ? "On your own" : `${game.joined} of ${game.size} players`}{game.ranked && ", ranked"}</span>
                <span className="text-muted-foreground">
                  {!game.finishedAt ? (game.settledAt ? (game.started ? "Not finished" : "Not played") : `Your turn, until ${closingTime(game.closesAt, learner.timeZone)}`) : `${game.score} points`}
                  {game.finishedAt && game.size > 1 && (game.place ? `, place ${game.place}` : game.settledAt ? ", nobody joined" : ", waiting")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-4"><h2>Your player</h2><PlayerSettings listed={player.listed} /></section>
    </div>
  );
}
