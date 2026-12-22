import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { MatchPlay } from "@/components/compete/MatchPlay";
import { hasServerVoice } from "@/lib/audio/tts";
import { presentMatch } from "@/lib/compete/present";
import { DIFFICULTY_LABELS, DIRECTION_LABELS, GAME_INFO } from "@/lib/compete/types";
import { getMatch, settleMatches } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Match" };

export default async function MatchPage({ params }: PageProps<"/compete/match/[id]">) {
  const { db, learner } = await requireLearner();
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  await settleMatches(db);
  const detail = await getMatch(db, learner.id, id.data);
  if (!detail) notFound();
  const match = presentMatch(detail);
  const info = GAME_INFO[match.game];
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1>{info.title}</h1>
        <p className="max-w-prose">{info.how}</p>
        <p className="text-muted-foreground">{match.size === 1 ? "On your own" : match.size === 2 ? "1 on 1" : `Group of ${match.size}`}{match.ranked && ", ranked"}{info.directed && `. ${DIFFICULTY_LABELS[match.settings.difficulty]}. ${DIRECTION_LABELS[match.settings.direction]}`}</p>
      </header>
      <MatchPlay initial={match} serverVoice={hasServerVoice()} />
    </div>
  );
}
