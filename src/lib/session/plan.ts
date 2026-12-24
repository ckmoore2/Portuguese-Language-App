import "server-only";
import { isAiConfigured } from "@/lib/ai/provider";
import { wantedMissions } from "@/lib/content/goals";
import { findItem } from "@/lib/content/missions";
import type { Db } from "@/lib/db/client";
import { dueCards, listContext, metMissions, missionStats, studyRecords, type Learner } from "@/lib/db/repo";
import type { MissionItem } from "@/lib/game/types";
import { buildPath, secondMission, type Path } from "./path";
import { buildRotation, phaseFor, type Block, type Phase } from "./rotation";

export interface SessionPlan {
  phase: Phase;
  path: Path;
  step: number;
  blocks: Block[];
  reviewItems: MissionItem[];
  tutorAvailable: boolean;
}

export async function pathWithPlays(db: Db, learner: Learner) {
  const [study, plays, met] = await Promise.all([studyRecords(db, learner.id), missionStats(db, learner.id), metMissions(db, learner.id)]);
  return { study, plays, path: buildPath({ cefr: learner.cefrLevel, study, plays, metMissions: met }) };
}

export const loadPath = async (db: Db, learner: Learner): Promise<Path> => (await pathWithPlays(db, learner)).path;

export async function planSession(db: Db, learner: Learner): Promise<SessionPlan> {
  const [{ path, plays }, context, due] = await Promise.all([pathWithPlays(db, learner), listContext(db, learner.id), dueCards(db, learner.id)]);
  const step = plays.reduce((sum, row) => sum + row.plays, 0);
  const phase = phaseFor(path.unitsDone, learner.cefrLevel);
  const reviewItems = due.map(findItem).filter((item): item is MissionItem => Boolean(item));
  const tutorAvailable = isAiConfigured();
  const blocks = buildRotation({
    phase,
    step,
    lessons: path.lessons,
    text: path.text,
    missions: [path.current.mission, secondMission(path, wantedMissions(context.map((row) => row.factText)), plays, step)],
    dueReviews: reviewItems.length,
    tutorAvailable,
  });
  return { phase, path, step, blocks, reviewItems, tutorAvailable };
}
