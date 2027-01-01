import { randomInt } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { TileGames } from "@/components/games/tiles/TileGames";
import { hasServerVoice } from "@/lib/audio/tts";
import { BANK, lisbonDay, openPacks } from "@/lib/content/bank";
import { decksFor, DOMINO_SETS, FRESH, SENTENCE_CHAINS, type TileDeck } from "@/lib/content/tiles";
import { bankCards, dueCards } from "@/lib/db/repo";
import { bankStage, dominoOfTheDay, rotate } from "@/lib/game/rotation";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Card and tile games" };

const longDate = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

export default async function GamesPage() {
  const { db, learner } = await requireLearner();
  const [due, cards] = await Promise.all([dueCards(db, learner.id, 200), bankCards(db, learner.id)]);
  const now = new Date();
  const seed = randomInt(1_000_000);
  const packs = openPacks(now);
  const stage = bankStage(packs, cards, learner.cefrLevel);

  const fresh = (["words", "sentences"] as const).map((kind): TileDeck => {
    const deals = rotate(packs, cards, stage.level, kind, now, seed);
    return {
      id: `fresh_${kind}`,
      group: FRESH,
      title: kind === "words" ? "Fresh words" : "Fresh sentences",
      goal: kind === "words" ? "Words due for another look, with a few new ones mixed in." : "Put the two halves of each sentence back together.",
      rightLang: kind === "words" ? "en" : "pt-PT",
      showEnglish: kind === "sentences",
      pairs: deals[0],
      deals,
      extras: { perRound: stage.extras, pool: [...new Set(deals.flat())] },
    };
  });
  const count = (kind: "words" | "sentences") => packs.filter((pack) => pack.kind === kind).reduce((sum, pack) => sum + pack.entries.length, 0);
  const next = BANK.map((pack) => pack.from).filter((day) => day > lisbonDay(now)).sort()[0];

  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <h1>Card and tile games</h1>
        <p className="max-w-prose">Practice on your own, with no points and no hurry. To play against other people, open <Link href="/compete" className="underline underline-offset-4">Compete</Link>.</p>
        <p className="max-w-prose">You&apos;re on {stage.level} words and sentences, and {stage.stuck} of {stage.total} have stuck so far.{next ? ` New ones arrive on ${longDate(next)}.` : ""}</p>
        <details className="max-w-prose">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold underline underline-offset-4">How the decks work</summary>
          <div className="space-y-3">
            <p>Fresh decks shuffle each time you play. New packs open on Mondays in Lisbon. Choose Fresh words or Fresh sentences under Dominoes to practise full translations. In Word pairs, a word you miss comes back tomorrow, and one you know waits longer. As more of them stick, harder words and trickier boards open up. The sprint is just for fun and isn&apos;t saved.</p>
            <p>The bank holds {count("words")} words and {count("sentences")} sentences so far.</p>
            <p>In the other decks, mission words that are due for review come up first. In Word pairs without the clock, a mission word you miss twice comes back tomorrow if you&apos;ve already met it.</p>
          </div>
        </details>
      </header>
      <TileGames storageKey={`tiles:v1:${learner.id}`} decks={[...fresh, ...decksFor(learner.selectedRegion)]} due={[...due, ...cards.filter((card) => card.dueAt <= now).map((card) => card.itemId)]} seed={seed} serverVoice={hasServerVoice()} startDomino={dominoOfTheDay([...DOMINO_SETS, ...SENTENCE_CHAINS], learner.cefrLevel, now)} />
    </div>
  );
}
