import { randomInt } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { TileGames } from "@/components/games/tiles/TileGames";
import { hasServerVoice } from "@/lib/audio/tts";
import { decksFor } from "@/lib/content/tiles";
import { dueCards } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Card and tile games" };

export default async function GamesPage() {
  const { db, learner } = await requireLearner();
  const due = await dueCards(db, learner.id, 200);
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1>Card and tile games</h1>
        <p className="max-w-prose">Practice on your own, with no points and no hurry. Mission words that are due for review come up first. In Word pairs without the clock, a mission word you miss twice comes back tomorrow if you&apos;ve already met it. To play against other people, open <Link href="/compete" className="underline underline-offset-4">Compete</Link>.</p>
      </header>
      <TileGames decks={decksFor(learner.selectedRegion)} due={due} seed={randomInt(1_000_000)} serverVoice={hasServerVoice()} />
    </div>
  );
}
