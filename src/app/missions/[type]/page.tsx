import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MISSIONS } from "@/lib/content/missions";
import { missionStats } from "@/lib/db/repo";
import { missionTypeSchema } from "@/lib/domain";
import { requireLearner } from "@/lib/learner";
import { MissionPlayer } from "./MissionPlayer";

export async function generateMetadata({ params }: PageProps<"/missions/[type]">): Promise<Metadata> {
  const type = missionTypeSchema.safeParse((await params).type);
  return { title: type.success ? MISSIONS[type.data].title : "Mission" };
}

export default async function MissionPage({ params }: PageProps<"/missions/[type]">) {
  const type = missionTypeSchema.safeParse((await params).type);
  if (!type.success) notFound();
  const { db, learner } = await requireLearner();
  const plays = (await missionStats(db, learner.id)).reduce((sum, row) => sum + row.plays, 0);
  return (
    <MissionPlayer
      missionType={type.data}
      region={learner.selectedRegion}
      scaffolding={learner.pedagogy.scaffoldingLevel}
      weakItemIds={learner.pedagogy.activeWeaknesses.map((w) => w.tag)}
      seed={plays * 101 + 7}
    />
  );
}
