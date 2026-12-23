import "server-only";
import { EMBEDDING_MODEL, embedTexts } from "@/lib/ai/embeddings";
import type { CefrLevel, Region, TeachingStyle, Timeline, Weakness } from "@/lib/domain";
import type { Db } from "@/lib/db/client";
import { findLesson } from "@/lib/content/lessons";
import { findItem } from "@/lib/content/missions";
import { listContext, nearestContext, recentFriction, type Learner } from "@/lib/db/repo";
import { loadPath } from "@/lib/session/plan";

export interface TutorBriefing {
  region: Region;
  cefr: CefrLevel;
  timeline: Timeline;
  scaffolding: number;
  style: TeachingStyle;
  weaknesses: Weakness[];
  /** What the lessons are on now, so the tutor practices the same thing. */
  unit: { title: string; level: string; canDo: string; patterns: string[]; known: string[] };
  facts: string[];
}

const MAX_FACTS = 8;

const patternOf = (lessonId: string) => findLesson(lessonId)?.pattern ?? lessonId;
/** Ids mean nothing to the tutor, so send the pattern or the phrase behind them. */
const nameOf = (tag: string) => findLesson(tag)?.pattern ?? findItem(tag)?.phrase ?? tag;

/** Goals always go in; the remaining slots go to whatever is closest to the current topic. */
export async function buildBriefing(db: Db, learner: Learner, topic: string): Promise<TutorBriefing> {
  const [friction, path, all, relevant] = await Promise.all([
    recentFriction(db, learner.id, 5),
    loadPath(db, learner),
    listContext(db, learner.id),
    relevantFacts(db, learner.id, topic),
  ]);
  const goals = all.filter((row) => row.category === "relocation_goal").map((row) => row.factText);
  const recent = all.map((row) => row.factText);
  return {
    region: learner.selectedRegion,
    cefr: learner.cefrLevel,
    timeline: learner.relocationTimeline,
    scaffolding: learner.pedagogy.scaffoldingLevel,
    style: learner.pedagogy.preferredStyle,
    weaknesses: friction.map(({ tag, count }) => ({ tag: nameOf(tag), count })),
    unit: {
      title: path.current.title, level: path.current.level, canDo: path.current.canDo,
      patterns: path.current.lessons.map(patternOf),
      known: path.units.flatMap((entry) => (entry.status === "assumed" ? [...entry.unit.lessons] : entry.lessonsMet)).filter((id) => !path.current.lessons.includes(id)).map(patternOf),
    },
    facts: [...new Set([...goals, ...relevant, ...recent])].slice(0, MAX_FACTS),
  };
}

async function relevantFacts(db: Db, userId: string, topic: string): Promise<string[]> {
  if (!topic.trim()) return [];
  try {
    const vectors = await embedTexts([topic.slice(0, 1000)]);
    if (!vectors?.[0]) return [];
    return (await nearestContext(db, userId, vectors[0], EMBEDDING_MODEL, 5)).map((row) => row.factText);
  } catch (error) {
    // Personalization is optional; the lesson should go on without it.
    console.error("Context search failed", error);
    return [];
  }
}
