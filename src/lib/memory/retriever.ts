import "server-only";
import { EMBEDDING_MODEL, embedTexts } from "@/lib/ai/embeddings";
import type { CefrLevel, Region, TeachingStyle, Timeline, Weakness } from "@/lib/domain";
import type { Db } from "@/lib/db/client";
import { listContext, nearestContext, recentFriction, type Learner } from "@/lib/db/repo";

export interface TutorBriefing {
  region: Region;
  cefr: CefrLevel;
  timeline: Timeline;
  scaffolding: number;
  style: TeachingStyle;
  weaknesses: Weakness[];
  facts: string[];
}

const MAX_FACTS = 8;

/** Goals always go in; the remaining slots go to whatever is closest to the current topic. */
export async function buildBriefing(db: Db, learner: Learner, topic: string): Promise<TutorBriefing> {
  const [weaknesses, all, relevant] = await Promise.all([
    recentFriction(db, learner.id, 5),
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
    weaknesses,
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
