import { and, asc, count, desc, eq, gte, inArray, isNotNull, lte, sql } from "drizzle-orm";
import type { CefrLevel, ContextCategory, EventType, MissionType, Region, TeachingStyle, Timeline, Weakness } from "@/lib/domain";
import type { CompletedRound } from "@/lib/game/types";
import { NEW_CARD, schedule, type Recall } from "@/lib/session/srs";
import type { Db } from "./client";
import { gameProgress, learningEvents, pedagogyProfile, reviewCards, userContext, users } from "./schema";

/**
 * Every query lives here and every function takes userId, because the server connection
 * bypasses row level security. Leaving out a userId filter would leak data between learners.
 */

const FRICTION: EventType[] = ["grammar_error", "pronunciation_miss", "recognition_miss", "lookup", "audio_replay"];
const FRICTION_WINDOW_DAYS = 30;

export interface NewEvent {
  eventType: EventType;
  conceptTag: string;
  userSnippet?: string | null;
  correctionOrNote?: string | null;
}

export async function getLearner(db: Db, userId: string) {
  const [row] = await db
    .select()
    .from(users)
    .innerJoin(pedagogyProfile, eq(pedagogyProfile.userId, users.id))
    .where(eq(users.id, userId));
  return row ? { ...row.users, pedagogy: row.pedagogy_profile } : null;
}
export type Learner = NonNullable<Awaited<ReturnType<typeof getLearner>>>;

const STARTING_SCAFFOLD: Record<CefrLevel, number> = { A0: 5, A1: 5, A2: 4, B1: 3, B2: 2 };

export async function saveOnboarding(
  db: Db,
  userId: string,
  input: { region: Region; cefr: CefrLevel; timeline: Timeline; style: TeachingStyle; goalFacts: string[]; interest?: string },
) {
  const profile = { selectedRegion: input.region, cefrLevel: input.cefr, relocationTimeline: input.timeline };
  await db.transaction(async (tx) => {
    const [before] = await tx.select({ cefr: users.cefrLevel }).from(users).where(eq(users.id, userId));
    await tx.insert(users).values({ id: userId, ...profile }).onConflictDoUpdate({ target: users.id, set: profile });
    const pedagogy = { preferredStyle: input.style, scaffoldingLevel: STARTING_SCAFFOLD[input.cefr], updatedAt: new Date() };
    await tx
      .insert(pedagogyProfile)
      .values({ userId, ...pedagogy })
      .onConflictDoUpdate({
        target: pedagogyProfile.userId,
        // Help level adapts with play. Only a new self-rated level resets it.
        set: before?.cefr === input.cefr ? { preferredStyle: input.style, updatedAt: new Date() } : pedagogy,
      });
    // Goals are replaced as a set; anything else the tutor has learned is kept.
    await tx.delete(userContext).where(and(eq(userContext.userId, userId), eq(userContext.category, "relocation_goal")));
    const rows = input.goalFacts.map((factText) => ({ userId, category: "relocation_goal" as ContextCategory, factText }));
    if (input.interest) {
      // Typing the same note again moves it to the top instead of listing it twice.
      await tx.delete(userContext).where(and(eq(userContext.userId, userId), eq(userContext.factText, input.interest)));
      rows.push({ userId, category: "neighborhood_interest", factText: input.interest });
    }
    if (rows.length) await tx.insert(userContext).values(rows);
  });
}

export async function listContext(db: Db, userId: string) {
  return db
    .select({ id: userContext.id, category: userContext.category, factText: userContext.factText })
    .from(userContext)
    .where(eq(userContext.userId, userId))
    .orderBy(desc(userContext.updatedAt))
    .limit(100);
}

export async function deleteContext(db: Db, userId: string, id: string) {
  await db.delete(userContext).where(and(eq(userContext.userId, userId), eq(userContext.id, id)));
}

export async function nearestContext(db: Db, userId: string, embedding: number[], model: string, limit: number) {
  const distance = sql<number>`${userContext.embedding} <=> ${JSON.stringify(embedding)}::vector`;
  return db
    .select({ category: userContext.category, factText: userContext.factText })
    .from(userContext)
    .where(and(eq(userContext.userId, userId), eq(userContext.embeddingModel, model), isNotNull(userContext.embedding)))
    .orderBy(asc(distance))
    .limit(limit);
}

export interface NewContext {
  category: ContextCategory;
  factText: string;
  embedding: number[] | null;
  embeddingModel: string | null;
}

export async function addContext(db: Db, userId: string, facts: NewContext[]) {
  const known = new Set((await listContext(db, userId)).map((row) => row.factText.toLowerCase()));
  const fresh = facts.filter((fact) => !known.has(fact.factText.toLowerCase()));
  if (fresh.length) await db.insert(userContext).values(fresh.map((fact) => ({ userId, ...fact })));
  return fresh.length;
}

export async function addEvents(db: Db, userId: string, events: NewEvent[]) {
  if (events.length) await db.insert(learningEvents).values(events.map((event) => ({ userId, ...event })));
}

export async function recentFriction(db: Db, userId: string, limit = 8): Promise<Weakness[]> {
  const since = new Date(Date.now() - FRICTION_WINDOW_DAYS * 86_400_000);
  const total = count();
  const rows = await db
    .select({ tag: learningEvents.conceptTag, count: total })
    .from(learningEvents)
    .where(and(eq(learningEvents.userId, userId), inArray(learningEvents.eventType, FRICTION), gte(learningEvents.createdAt, since)))
    .groupBy(learningEvents.conceptTag)
    .orderBy(desc(total), asc(learningEvents.conceptTag))
    .limit(limit);
  return rows;
}

export async function updatePedagogy(
  db: Db,
  userId: string,
  change: { scaffoldingDelta?: number; preferredStyle?: TeachingStyle | null },
) {
  const activeWeaknesses = await recentFriction(db, userId);
  await db
    .update(pedagogyProfile)
    .set({
      activeWeaknesses,
      updatedAt: new Date(),
      ...(change.preferredStyle ? { preferredStyle: change.preferredStyle } : {}),
      ...(change.scaffoldingDelta
        ? { scaffoldingLevel: sql`least(5, greatest(1, ${pedagogyProfile.scaffoldingLevel} + ${change.scaffoldingDelta}::int))` }
        : {}),
    })
    .where(eq(pedagogyProfile.userId, userId));
}

export async function saveMission(
  db: Db,
  userId: string,
  result: { missionType: MissionType; region: Region; rounds: CompletedRound[]; accuracy: number | null },
) {
  await db.insert(gameProgress).values({
    userId,
    missionType: result.missionType,
    region: result.region,
    objectivesCompleted: result.rounds,
    accuracyScore: result.accuracy,
  });
}

export async function missionStats(db: Db, userId: string) {
  return db
    .select({
      missionType: gameProgress.missionType,
      plays: count(),
      best: sql<number | null>`max(${gameProgress.accuracyScore})`,
    })
    .from(gameProgress)
    .where(eq(gameProgress.userId, userId))
    .groupBy(gameProgress.missionType);
}

/** Newest first. 60 missions is more than the standards ever look back over. */
export async function recentPlays(db: Db, userId: string, limit = 60) {
  return db
    .select({ completedAt: gameProgress.completedAt, rounds: gameProgress.objectivesCompleted })
    .from(gameProgress)
    .where(eq(gameProgress.userId, userId))
    .orderBy(desc(gameProgress.completedAt))
    .limit(limit);
}

/** Item ids whose next review is at least `days` away, which means they were recalled on several days. */
export async function keptItemIds(db: Db, userId: string, days: number): Promise<string[]> {
  const rows = await db
    .select({ itemId: reviewCards.itemId })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), gte(reviewCards.intervalDays, days)));
  return rows.map((row) => row.itemId);
}

export async function gradeCards(db: Db, userId: string, outcomes: ReadonlyMap<string, Recall>, now = new Date()) {
  if (outcomes.size === 0) return;
  const ids = [...outcomes.keys()];
  const existing = await db
    .select()
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), inArray(reviewCards.itemId, ids)));
  const byId = new Map(existing.map((card) => [card.itemId, card]));
  const rows = ids.map((itemId) => ({
    userId,
    itemId,
    ...schedule(byId.get(itemId) ?? NEW_CARD, outcomes.get(itemId) ?? false, now),
  }));
  await db
    .insert(reviewCards)
    .values(rows)
    .onConflictDoUpdate({
      target: [reviewCards.userId, reviewCards.itemId],
      set: { intervalDays: sql`excluded.interval_days`, ease: sql`excluded.ease`, dueAt: sql`excluded.due_at` },
    });
}

export async function dueCards(db: Db, userId: string, limit = 8, now = new Date()): Promise<string[]> {
  const rows = await db
    .select({ itemId: reviewCards.itemId })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), lte(reviewCards.dueAt, now)))
    .orderBy(asc(reviewCards.dueAt))
    .limit(limit);
  return rows.map((row) => row.itemId);
}

export async function updateProfile(db: Db, userId: string, change: { displayName?: string | null; saveTutorNotes?: boolean }) {
  await db.update(users).set(change).where(eq(users.id, userId));
}

/** Everything stored about one learner, for their own copy. Embeddings are left out: they are only an index of the notes. */
export async function exportLearner(db: Db, userId: string) {
  const [profile, teaching, notes, events, missions, reviews] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)),
    db.select().from(pedagogyProfile).where(eq(pedagogyProfile.userId, userId)),
    db
      .select({ category: userContext.category, text: userContext.factText, updatedAt: userContext.updatedAt })
      .from(userContext)
      .where(eq(userContext.userId, userId)),
    db.select().from(learningEvents).where(eq(learningEvents.userId, userId)),
    db.select().from(gameProgress).where(eq(gameProgress.userId, userId)),
    db.select().from(reviewCards).where(eq(reviewCards.userId, userId)),
  ]);
  return { profile: profile[0] ?? null, teaching: teaching[0] ?? null, notes, events, missions, reviews };
}

/** Cascades to every table that holds learner data. */
export async function deleteLearner(db: Db, userId: string) {
  await db.delete(users).where(eq(users.id, userId));
}
