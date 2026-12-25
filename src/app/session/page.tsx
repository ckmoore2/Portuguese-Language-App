import { randomInt } from "node:crypto";
import type { Metadata } from "next";
import { SessionRunner } from "@/components/session/SessionRunner";
import { requireLearner } from "@/lib/learner";
import { planSession } from "@/lib/session/plan";

export const metadata: Metadata = { title: "Session" };

export default async function SessionPage() {
  const { db, learner } = await requireLearner();
  const { step, blocks, reviewItems, tutorAvailable } = await planSession(db, learner);
  return (
    <SessionRunner
      plan={{ seed: randomInt(2 ** 31), step, blocks, reviewItems, tutorAvailable }}
      region={learner.selectedRegion}
      scaffolding={learner.pedagogy.scaffoldingLevel}
      weakItemIds={learner.pedagogy.activeWeaknesses.map((w) => w.tag)}
    />
  );
}
