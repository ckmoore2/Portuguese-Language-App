import "server-only";
import { isAiConfigured } from "@/lib/ai/provider";
import { missionOrder } from "@/lib/content/goals";
import { findItem } from "@/lib/content/missions";
import type { Db } from "@/lib/db/client";
import { dueCards, listContext, missionStats, type Learner } from "@/lib/db/repo";
import type { MissionItem } from "@/lib/game/types";
import { buildRotation, phaseFor, type Block, type Phase } from "./rotation";

export interface SessionPlan {
  phase: Phase;
  step: number;
  blocks: Block[];
  reviewItems: MissionItem[];
}

export async function planSession(db: Db, learner: Learner): Promise<SessionPlan> {
  const [context, stats, due] = await Promise.all([listContext(db, learner.id), missionStats(db, learner.id), dueCards(db, learner.id)]);
  const step = stats.reduce((sum, row) => sum + row.plays, 0);
  const phase = phaseFor(step, learner.cefrLevel);
  const reviewItems = due.map(findItem).filter((item): item is MissionItem => Boolean(item));
  const blocks = buildRotation({
    phase,
    step,
    missions: missionOrder(context.map((row) => row.factText)),
    dueReviews: reviewItems.length,
    tutorAvailable: isAiConfigured(),
  });
  return { phase, step, blocks, reviewItems };
}
