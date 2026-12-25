import { BANK_PREFIX } from "@/lib/content/bank";
import { randomInt } from "node:crypto";
import { and, asc, count, desc, eq, gt, gte, inArray, isNotNull, isNull, like, notLike, lt, lte, max, or, sql } from "drizzle-orm";
import { play as applyMove, playMs, SPRINT_MS, startPlay, type Move, type PlayState } from "@/lib/compete/engine";
import {
  addDays, BADGE_COINS, DAILY_CAP, DAILY_GOAL, dayIn, leaguePoints, longestStreak, nextTier, placeOf, playPoints, podStreak,
  POINTS, ratingChanges, splitPot, streak, weekOf, type Entrant,
} from "@/lib/compete/rules";
import type { GameId, Leaver, MatchSettings } from "@/lib/compete/types";
import { BADGES, type BadgeStats } from "@/lib/content/badges";
import type { CefrLevel, ContextCategory, EventType, MissionType, Region, StudyKind, TeachingStyle, Timeline, Weakness } from "@/lib/domain";
import type { CompletedRound } from "@/lib/game/types";
import { NEW_CARD, schedule, type Recall } from "@/lib/session/srs";
import type { StudyRecord } from "@/lib/session/path";
import { judgeProgress, KEPT_INTERVAL_DAYS, missionMeetsStandard, SKILLS, STANDARD } from "@/lib/standards";
import type { Db } from "./client";
import {
  activityDays, badges, gameProgress, leagueWeeks, learningEvents, matches, matchPlayers, pedagogyProfile, players, pledges, podMembers, pods,
  reviewCards, storyLines, studyResults, userContext, users,
} from "./schema";

/** The database or an open transaction. */
type Conn = Pick<Db, "select" | "selectDistinctOn" | "insert" | "update" | "delete" | "execute" | "transaction">;

/**
 * Every query lives here and every function takes userId, because the server connection
 * bypasses row level security. Leaving out a userId filter would leak data between learners.
 *
 * Competing is the one place learners see each other. Those functions return public names and scores,
 * never another learner's id, and only for people who joined.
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

/** Missions that met the standard at least once. */
export async function metMissions(db: Db, userId: string): Promise<MissionType[]> {
  // Every skill at the bar means the average is too, so the database can skip the rest.
  const rows = await db
    .select({ missionType: gameProgress.missionType, rounds: gameProgress.objectivesCompleted })
    .from(gameProgress)
    .where(and(eq(gameProgress.userId, userId), gte(gameProgress.accuracyScore, STANDARD)));
  const met = rows.filter(({ rounds }) => missionMeetsStandard(rounds));
  return [...new Set(met.map((row) => row.missionType))];
}

export async function saveStudy(db: Db, userId: string, result: { kind: StudyKind; itemId: string; score: number | null }) {
  await db
    .insert(studyResults)
    .values({ userId, kind: result.kind, itemId: result.itemId, best: result.score })
    .onConflictDoUpdate({
      target: [studyResults.userId, studyResults.kind, studyResults.itemId],
      set: { best: sql`greatest(${studyResults.best}, excluded.best)`, tries: sql`${studyResults.tries} + 1`, updatedAt: new Date() },
    });
}

export async function studyRecords(db: Db, userId: string): Promise<(StudyRecord & { updatedAt: Date })[]> {
  return db
    .select({ kind: studyResults.kind, itemId: studyResults.itemId, best: studyResults.best, tries: studyResults.tries, updatedAt: studyResults.updatedAt })
    .from(studyResults)
    .where(eq(studyResults.userId, userId));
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
    .where(and(eq(reviewCards.userId, userId), notLike(reviewCards.itemId, "loom:%"), notLike(reviewCards.itemId, `${BANK_PREFIX}%`), gte(reviewCards.intervalDays, days)));
  return rows.map((row) => row.itemId);
}

export async function gradeCards(db: Conn, userId: string, outcomes: ReadonlyMap<string, Recall>, now = new Date()) {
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

/** Brings words back tomorrow after a miss in a game. Words that aren't in review yet are left alone: nobody can forget what they haven't learned. */
export async function bringBack(db: Db, userId: string, itemIds: readonly string[]) {
  if (itemIds.length === 0) return;
  const rows = await db.select({ itemId: reviewCards.itemId }).from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), inArray(reviewCards.itemId, [...itemIds])));
  await gradeCards(db, userId, new Map(rows.map((row) => [row.itemId, false])));
}

/** The review dates of bank words and sentences, which have a queue of their own. */
export async function bankCards(db: Db, userId: string) {
  return db.select({ itemId: reviewCards.itemId, intervalDays: reviewCards.intervalDays, dueAt: reviewCards.dueAt })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), like(reviewCards.itemId, `${BANK_PREFIX}%`)));
}

/** Listening cards share the scheduling algorithm but have a separate queue from mission items. */
export async function loomReviews(db: Db, userId: string) {
  return db.select({ itemId: reviewCards.itemId, dueAt: reviewCards.dueAt })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), like(reviewCards.itemId, "loom:%")));
}

export async function dueCards(db: Db, userId: string, limit = 8, now = new Date()): Promise<string[]> {
  const rows = await db
    .select({ itemId: reviewCards.itemId })
    .from(reviewCards)
    .where(and(eq(reviewCards.userId, userId), notLike(reviewCards.itemId, "loom:%"), notLike(reviewCards.itemId, `${BANK_PREFIX}%`), lte(reviewCards.dueAt, now)))
    .orderBy(asc(reviewCards.dueAt))
    .limit(limit);
  return rows.map((row) => row.itemId);
}

export async function updateProfile(db: Db, userId: string, change: { displayName?: string | null; avatar?: string | null; saveTutorNotes?: boolean }) {
  await db.update(users).set(change).where(eq(users.id, userId));
}

/** Everything stored about one learner, for their own copy. Embeddings are left out: they are only an index of the notes. */
export async function exportLearner(db: Db, userId: string) {
  const [profile, teaching, notes, events, missions, reviews, days, earned, player, games, league, pod, story, coinGoals, study] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)),
    db.select().from(pedagogyProfile).where(eq(pedagogyProfile.userId, userId)),
    db
      .select({ category: userContext.category, text: userContext.factText, updatedAt: userContext.updatedAt })
      .from(userContext)
      .where(eq(userContext.userId, userId)),
    db.select().from(learningEvents).where(eq(learningEvents.userId, userId)),
    db.select().from(gameProgress).where(eq(gameProgress.userId, userId)),
    db.select().from(reviewCards).where(eq(reviewCards.userId, userId)),
    db.select().from(activityDays).where(eq(activityDays.userId, userId)),
    db.select().from(badges).where(eq(badges.userId, userId)),
    db.select().from(players).where(eq(players.userId, userId)),
    // The saved game state is left out: it holds the answers to matches other people may still be playing.
    db
      .select({
        game: matches.game, settings: matches.settings, size: matches.size, ranked: matches.ranked, joinedAt: matchPlayers.joinedAt,
        finishedAt: matchPlayers.finishedAt, score: matchPlayers.score, ms: matchPlayers.ms, place: matchPlayers.place, ratingChange: matchPlayers.ratingChange,
      })
      .from(matchPlayers)
      .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
      .where(eq(matchPlayers.userId, userId)),
    db.select().from(leagueWeeks).where(eq(leagueWeeks.userId, userId)),
    db.select().from(podMembers).where(eq(podMembers.userId, userId)),
    db.select().from(storyLines).where(eq(storyLines.userId, userId)),
    db.select().from(pledges).where(eq(pledges.userId, userId)),
    db.select().from(studyResults).where(eq(studyResults.userId, userId)),
  ]);
  return {
    profile: profile[0] ?? null, teaching: teaching[0] ?? null, notes, events, missions, reviews, study,
    activity: days, badges: earned, player: player[0] ?? null, games, league, pod: pod[0] ?? null, story, coinGoals,
  };
}

/** Cascades to every table that holds learner data. */
export async function deleteLearner(db: Db, userId: string) {
  await db.transaction(async (tx) => {
    await leavePod(tx, userId); // so an empty pod doesn't stay behind
    await leaveMatches(tx, userId);
    await tx.delete(users).where(eq(users.id, userId));
  });
}

// ---------- Daily activity, badges and coins ----------

async function todayFor(db: Conn, userId: string, now: Date): Promise<string> {
  const [row] = await db.select({ zone: users.timeZone }).from(users).where(eq(users.id, userId));
  return dayIn(row?.zone ?? "UTC", now);
}

export interface EffortInput {
  speaking?: number;
  reading?: number;
  cards?: number;
  /** Points from a finished game, already worked out. */
  play?: number;
}

const GOAL_COINS = 5;

/** Adds to today's effort. Reaching the daily goal pays coins once, on the change that crosses it. */
export async function addEffort(db: Conn, userId: string, effort: EffortInput, now = new Date()) {
  const { speaking = 0, reading = 0, cards = 0, play = 0 } = effort;
  const earned = speaking * POINTS.speaking + reading * POINTS.reading + cards * POINTS.card + play;
  if (earned <= 0) return;
  await db.transaction(async (tx) => {
    const day = await todayFor(tx, userId, now);
    const today = and(eq(activityDays.userId, userId), eq(activityDays.day, day));
    await tx.insert(activityDays).values({ userId, day }).onConflictDoNothing();
    // Locked, so two results saved at once can't both collect the coins.
    const [before] = await tx.select().from(activityDays).where(today).for("update");
    const points = Math.min(DAILY_CAP, before.points + earned);
    await tx
      .update(activityDays)
      .set({ speaking: before.speaking + speaking, reading: before.reading + reading, cards: before.cards + cards, points })
      .where(today);
    if (before.points < DAILY_GOAL && points >= DAILY_GOAL) {
      await tx.update(users).set({ coins: sql`${users.coins} + ${GOAL_COINS}::int` }).where(eq(users.id, userId));
    }
  });
}

export async function recordVisit(db: Conn, userId: string, timeZone: string, now = new Date()) {
  await db.update(users).set({ timeZone }).where(eq(users.id, userId));
  await db
    .insert(activityDays)
    .values({ userId, day: dayIn(timeZone, now), visited: true })
    .onConflictDoUpdate({ target: [activityDays.userId, activityDays.day], set: { visited: true } });
}

const CHECK_IN_ROUNDS = 2;
/** Counts as two spoken rounds, once a day. */
export async function recordVoiceCheckIn(db: Conn, userId: string, now = new Date()) {
  await db.transaction(async (tx) => {
    const day = await todayFor(tx, userId, now);
    await tx.insert(activityDays).values({ userId, day }).onConflictDoNothing();
    const first = await tx
      .update(activityDays)
      .set({ spokeUp: true })
      .where(and(eq(activityDays.userId, userId), eq(activityDays.day, day), eq(activityDays.spokeUp, false)))
      .returning({ day: activityDays.day });
    if (first.length) await addEffort(tx, userId, { speaking: CHECK_IN_ROUNDS }, now);
  });
}

export async function dailySummary(db: Conn, userId: string, now = new Date()) {
  const [today, days, [me]] = await Promise.all([
    todayFor(db, userId, now),
    db.select().from(activityDays).where(eq(activityDays.userId, userId)),
    db.select({ coins: users.coins }).from(users).where(eq(users.id, userId)),
  ]);
  const goalDays = new Set(days.filter((row) => row.points >= DAILY_GOAL).map((row) => row.day));
  const row = days.find((entry) => entry.day === today);
  return { today, points: row?.points ?? 0, spokeUp: row?.spokeUp ?? false, streak: streak(goalDays, today), coins: me?.coins ?? 0 };
}

/** How many players who have since left the games came first. */
const firstsAmong = (leavers: readonly Leaver[]) => leavers.filter((leaver) => leaver.place === 1).length;

async function badgeStats(db: Db, userId: string): Promise<BadgeStats> {
  const [days, games, plays, kept, goals] = await Promise.all([
    db.select().from(activityDays).where(eq(activityDays.userId, userId)),
    db
      .select({
        game: matches.game, size: matches.size, place: matchPlayers.place,
        firsts: sql<number>`(select count(*)::int from ${matchPlayers} as others where others.match_id = ${matches.id} and others.place = 1)`, leavers: matches.leavers,
      })
      .from(matchPlayers)
      .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
      .where(and(eq(matchPlayers.userId, userId), isNotNull(matchPlayers.finishedAt))),
    recentPlays(db, userId),
    keptItemIds(db, userId, KEPT_INTERVAL_DAYS),
    db.select({ kept: pledges.kept }).from(pledges).where(and(eq(pledges.userId, userId), eq(pledges.kept, true))),
  ]);
  const visits = new Set(days.filter((row) => row.visited).map((row) => row.day));
  const { skills } = judgeProgress(plays, { kept: kept.length, total: 1 });
  return {
    loginDays: visits.size,
    loginStreak: longestStreak(visits),
    goalStreak: longestStreak(new Set(days.filter((row) => row.points >= DAILY_GOAL).map((row) => row.day))),
    finished: games.length,
    gamesTried: new Set(games.map((row) => row.game)).size,
    wins: games.filter((row) => row.size > 1 && row.place === 1 && row.firsts + firstsAmong(row.leavers) === 1).length, // a draw isn't a win
    wordsKept: kept.length,
    skillsMet: SKILLS.filter((skill) => skills[skill].level === "secure" || skills[skill].level === "strong").length,
    checkIns: days.filter((row) => row.spokeUp).length,
    pledgesKept: goals.length,
  };
}

/** Gives any badge the learner has reached and doesn't have. Returns the new ones. */
export async function awardBadges(db: Db, userId: string): Promise<string[]> {
  const stats = await badgeStats(db, userId);
  const reached = BADGES.filter((badge) => stats[badge.stat] >= badge.need);
  if (reached.length === 0) return [];
  return db.transaction(async (tx) => {
    const fresh = await tx
      .insert(badges)
      .values(reached.map((badge) => ({ userId, badgeId: badge.id })))
      .onConflictDoNothing()
      .returning({ id: badges.badgeId });
    if (fresh.length) await tx.update(users).set({ coins: sql`${users.coins} + ${fresh.length * BADGE_COINS}::int` }).where(eq(users.id, userId));
    return fresh.map((row) => row.id);
  });
}

export async function badgeProgress(db: Db, userId: string) {
  const [stats, earned] = await Promise.all([badgeStats(db, userId), db.select().from(badges).where(eq(badges.userId, userId))]);
  const when = new Map(earned.map((row) => [row.badgeId, row.earnedAt]));
  return BADGES.map((badge) => ({ ...badge, at: Math.min(stats[badge.stat], badge.need), earnedAt: when.get(badge.id) ?? null }));
}

// ---------- Players and matches ----------

export async function getPlayer(db: Conn, userId: string) {
  const [row] = await db.select().from(players).where(eq(players.userId, userId));
  return row ?? null;
}

/** False when someone already has that name. */
export async function joinPlay(db: Conn, userId: string, name: string, listed: boolean, now = new Date()): Promise<boolean> {
  const added = await db
    .insert(players)
    .values({ userId, name, listed, tierWeek: weekOf(dayIn("UTC", now)) })
    .onConflictDoNothing()
    .returning({ name: players.name });
  return added.length > 0;
}

export async function setListed(db: Conn, userId: string, listed: boolean) {
  await db.update(players).set({ listed }).where(eq(players.userId, userId));
}

/**
 * Takes the learner out of their matches. Other players keep a nameless result to be ranked against, so
 * leaving can't undo a loss. Matches nobody else is in are deleted.
 */
async function leaveMatches(tx: Conn, userId: string, now = new Date()) {
  const [me] = await tx.select({ rating: players.rating }).from(players).where(eq(players.userId, userId));
  if (!me) return;
  // Locked in one order, so nobody can join or settle these matches meanwhile.
  const mine = await tx
    .select({ id: matches.id, leavers: matches.leavers })
    .from(matches)
    .innerJoin(matchPlayers, eq(matchPlayers.matchId, matches.id))
    .where(eq(matchPlayers.userId, userId))
    .orderBy(asc(matches.id))
    .for("update", { of: matches });
  if (mine.length === 0) return;
  const entries = await tx.select().from(matchPlayers).where(inArray(matchPlayers.matchId, mine.map((match) => match.id)));
  const empty: string[] = [];
  for (const { id, leavers } of mine) {
    const inMatch = entries.filter((entry) => entry.matchId === id);
    const entry = inMatch.find((row) => row.userId === userId);
    if (!entry) continue;
    if (inMatch.length === 1) {
      empty.push(id);
      continue;
    }
    // A sprint that has run out counts, even if their browser never said so.
    const state = entry.state?.game === "sprint" ? applyMove(entry.state, { type: "tick" }, now.getTime()) : entry.state;
    const finished = state !== null && state.finishedAt !== null;
    const left: Leaver = { rating: me.rating, score: entry.score, ms: finished ? Math.round(playMs(state)) : 0, finished, place: entry.place };
    await tx.update(matches).set({ leavers: [...leavers, left] }).where(eq(matches.id, id));
  }
  if (empty.length) await tx.delete(matches).where(inArray(matches.id, empty));
}

/** Takes the learner off every board and out of every match and pod. Badges and practice stay. */
export async function leavePlay(db: Db, userId: string, now = new Date()) {
  await db.transaction(async (tx) => {
    await leavePod(tx, userId);
    await leaveMatches(tx, userId, now);
    await tx.delete(players).where(eq(players.userId, userId));
  });
}

const MATCH_HOURS = 24;
/** The least time someone gets when they join a match that has been open for a while. */
const JOIN_HOURS = 12;
/** Starting always leaves time to finish, even just before the match closes. */
const START_MINUTES = 10;
/** The match's closing time, moved later when it would leave less than this. */
const closesNoSoonerThan = (now: Date, ms: number) => sql`greatest(${matches.closesAt}, ${new Date(now.getTime() + ms).toISOString()}::timestamptz)`;
/** Players start out matched within this many rating points. The longer a match waits, the wider it looks. */
const RATING_GAP = 150;
const WIDEN_PER_HOUR = 50;
/** No I, O, 0 or 1, which are easy to mix up when read aloud. */
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 8 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");

export interface MatchRequest {
  game: GameId;
  settings: MatchSettings;
  size: number;
  ranked: boolean;
  /** A match for friends: nobody is matched in, they need the code. */
  withFriends: boolean;
}

/** Joins the open match closest to the learner's rating, if one is close enough, or starts one. Returns its id. */
export async function findMatch(db: Db, userId: string, request: MatchRequest, now = new Date()): Promise<string> {
  const { game, settings, size, withFriends } = request;
  const ranked = request.ranked && size > 1 && !withFriends;
  const settingsKey = [game, settings.difficulty, settings.direction, size, ranked ? "ranked" : "casual"].join(":");
  return db.transaction(async (tx) => {
    // One matchmaker at a time, so two people pressing at once meet instead of both waiting.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('matchmaking'))`);
    // Coming back to an unfinished match, not swapping it for easier questions.
    const [mine] = await tx
      .select({ id: matches.id })
      .from(matches)
      .innerJoin(matchPlayers, eq(matchPlayers.matchId, matches.id))
      .where(and(
        eq(matchPlayers.userId, userId), isNull(matchPlayers.finishedAt), eq(matches.settingsKey, settingsKey), isNull(matches.settledAt), gt(matches.closesAt, now),
        withFriends ? isNotNull(matches.code) : isNull(matches.code),
      ))
      .limit(1);
    if (mine) return mine.id;

    if (size > 1 && !withFriends) {
      const [me] = await tx.select({ rating: players.rating }).from(players).where(eq(players.userId, userId));
      const gap = sql`abs(avg(${players.rating}) - ${me?.rating ?? 1000}::int)`;
      const hoursOpen = sql`extract(epoch from ${now.toISOString()}::timestamptz - ${matches.createdAt}) / 3600`;
      const [open] = await tx
        .select({ id: matches.id })
        .from(matches)
        .innerJoin(matchPlayers, eq(matchPlayers.matchId, matches.id))
        .innerJoin(players, eq(players.userId, matchPlayers.userId))
        .where(and(
          eq(matches.settingsKey, settingsKey), isNull(matches.code), isNull(matches.settledAt),
          gt(matches.closesAt, new Date(now.getTime() + 10 * 60_000)), // enough time left to play it
        ))
        .groupBy(matches.id)
        .having(sql`count(*) + jsonb_array_length(${matches.leavers}) < ${size}::int and bool_and(${matchPlayers.userId} <> ${userId}::uuid) and ${gap} <= ${RATING_GAP}::int + ${WIDEN_PER_HOUR}::int * ${hoursOpen}`)
        .orderBy(asc(gap), asc(matches.createdAt))
        .limit(1);
      // Checked again while updating: the match may have settled or been deleted since.
      const [joined] = open
        ? await tx
            .update(matches)
            .set({ closesAt: closesNoSoonerThan(now, JOIN_HOURS * 3_600_000) })
            .where(and(eq(matches.id, open.id), isNull(matches.settledAt)))
            .returning({ id: matches.id })
        : [];
      if (joined) {
        await tx.insert(matchPlayers).values({ matchId: joined.id, userId });
        return joined.id;
      }
    }
    const [created] = await tx
      .insert(matches)
      .values({
        game, settings, settingsKey, size, ranked, seed: randomInt(2 ** 31 - 1), code: withFriends ? newCode() : null,
        createdAt: now, closesAt: new Date(now.getTime() + MATCH_HOURS * 3_600_000),
      })
      .returning({ id: matches.id });
    await tx.insert(matchPlayers).values({ matchId: created.id, userId });
    return created.id;
  });
}

/** Null when the code is wrong, the match is full or it's over. */
export async function joinMatchByCode(db: Db, userId: string, code: string, now = new Date()): Promise<string | null> {
  return db.transaction(async (tx) => {
    const [match] = await tx.select().from(matches).where(and(eq(matches.code, code), isNull(matches.settledAt), gt(matches.closesAt, now))).for("update");
    if (!match) return null;
    const inside = await tx.select({ userId: matchPlayers.userId }).from(matchPlayers).where(eq(matchPlayers.matchId, match.id));
    if (inside.some((row) => row.userId === userId)) return match.id;
    if (inside.length + match.leavers.length >= match.size) return null;
    await tx.update(matches).set({ closesAt: closesNoSoonerThan(now, JOIN_HOURS * 3_600_000) }).where(eq(matches.id, match.id));
    await tx.insert(matchPlayers).values({ matchId: match.id, userId });
    return match.id;
  });
}

/** Null unless the learner is in the match. */
export async function getMatch(db: Conn, userId: string, matchId: string) {
  const rows = await db
    .select({ match: matches, entry: matchPlayers, name: players.name, zone: users.timeZone })
    .from(matchPlayers)
    .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
    .innerJoin(players, eq(players.userId, matchPlayers.userId))
    .innerJoin(users, eq(users.id, matchPlayers.userId))
    .where(eq(matchPlayers.matchId, matchId))
    .orderBy(asc(matchPlayers.joinedAt));
  const mine = rows.find((row) => row.entry.userId === userId);
  if (!mine) return null;
  return {
    match: mine.match,
    state: mine.entry.state,
    /** The viewer's own time zone. */
    zone: mine.zone,
    entrants: rows.map(({ entry, name }) => ({
      name, isMe: entry.userId === userId, score: entry.score, ms: entry.ms, started: entry.state !== null, finished: entry.finishedAt !== null,
      place: entry.place, ratingChange: entry.ratingChange, phrase: entry.phrase,
    })),
  };
}
export type MatchDetail = NonNullable<Awaited<ReturnType<typeof getMatch>>>;

export async function sayPhrase(db: Conn, userId: string, matchId: string, phrase: string) {
  await db.update(matchPlayers).set({ phrase }).where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, userId)));
}

export async function myMatches(db: Conn, userId: string, limit = 12) {
  return db
    .select({
      id: matches.id, game: matches.game, size: matches.size, ranked: matches.ranked, settledAt: matches.settledAt, closesAt: matches.closesAt,
      finishedAt: matchPlayers.finishedAt, score: matchPlayers.score, place: matchPlayers.place, ratingChange: matchPlayers.ratingChange,
      started: sql<boolean>`${matchPlayers.state} is not null`,
      joined: sql<number>`(select count(*)::int from ${matchPlayers} as others where others.match_id = ${matches.id}) + jsonb_array_length(${matches.leavers})`,
    })
    .from(matchPlayers)
    .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
    .where(eq(matchPlayers.userId, userId))
    .orderBy(desc(matchPlayers.joinedAt))
    .limit(limit);
}

/** Saves a game after a move. A finished one also feeds reviews and the daily points. */
async function saveGame(tx: Conn, userId: string, matchId: string, after: PlayState, finishedAt: Date) {
  const done = after.finishedAt !== null;
  await tx
    .update(matchPlayers)
    .set({ state: after, score: after.score, ms: done ? Math.round(playMs(after)) : 0, finishedAt: done ? finishedAt : null })
    .where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, userId)));
  if (!done) return;
  // One miss outweighs any hit, as in missions.
  const recalled = new Map<string, Recall>();
  for (const { itemId, recall } of after.recalls) if (recalled.get(itemId) !== false) recalled.set(itemId, recall);
  await gradeCards(tx, userId, recalled, finishedAt);
  await addEffort(tx, userId, after.game === "shadow" ? { speaking: after.right } : { play: playPoints(after.activeMs, after.right) }, finishedAt);
}

/**
 * Starts the learner's game, or applies one move to it. The row is locked, so two quick taps can't
 * both count. Returns null when there is nothing to play.
 */
export async function moveInMatch(db: Db, userId: string, matchId: string, move: Move | "start", now = new Date()): Promise<PlayState | null> {
  const result = await db.transaction(async (tx) => {
    // Starting can move the closing time. The match is always locked before its players, so nothing waits in a circle.
    if (move === "start") await tx.select({ id: matches.id }).from(matches).where(eq(matches.id, matchId)).for("update");
    const [row] = await tx
      .select({ entry: matchPlayers, match: matches })
      .from(matchPlayers)
      .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
      .where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, userId)))
      .for("update", { of: matchPlayers });
    if (!row) return null;
    const { entry, match } = row;
    if (entry.finishedAt || match.settledAt || match.closesAt <= now) return entry.state;
    const before = entry.state;
    if (!before && move !== "start") return null;
    // Everyone in a Word Pairs match gets the words the first player got, even if the bank has grown since.
    const [first] = !before && match.game === "word_match"
      ? await tx.select({ state: matchPlayers.state }).from(matchPlayers).where(and(eq(matchPlayers.matchId, matchId), isNotNull(matchPlayers.state))).limit(1)
      : [];
    const after = !before ? startPlay(match.game, match.seed, match.settings, now.getTime(), first?.state?.words) : move === "start" ? before : applyMove(before, move, now.getTime());
    if (after === before) return after;
    if (!before) await tx.update(matches).set({ closesAt: closesNoSoonerThan(now, START_MINUTES * 60_000) }).where(eq(matches.id, matchId));
    await saveGame(tx, userId, matchId, after, now);
    return after;
  });
  if (result?.finishedAt) await settleMatches(db, now);
  return result;
}

/** Finishes sprints whose 60 seconds are up. A player who closed the tab keeps the score they had. */
async function finishSprints(db: Db, now: Date) {
  const overdue = await db
    .select({ matchId: matchPlayers.matchId, userId: matchPlayers.userId })
    .from(matchPlayers)
    .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
    .where(and(
      eq(matches.game, "sprint"), isNull(matches.settledAt), isNull(matchPlayers.finishedAt),
      // A little later than the clock, so a last answer still on its way isn't cut off.
      sql`(${matchPlayers.state}->>'startedAt')::bigint <= ${now.getTime() - SPRINT_MS - 5000}::bigint`,
    ));
  for (const { matchId, userId } of overdue) {
    await db.transaction(async (tx) => {
      const [entry] = await tx.select().from(matchPlayers).where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, userId))).for("update");
      if (!entry?.state || entry.finishedAt) return;
      const after = applyMove(entry.state, { type: "tick" }, now.getTime());
      if (after.finishedAt !== null) await saveGame(tx, userId, matchId, after, new Date(after.finishedAt));
    });
  }
}

/** Closes matches that are complete or out of time. There is no timer: pages and finished games call this. */
export async function settleMatches(db: Db, now = new Date()) {
  await finishSprints(db, now);
  const due = await db.select({ id: matches.id }).from(matches).where(readyToSettle(now)).limit(50);
  for (const { id } of due) await db.transaction((tx) => settleMatch(tx, id, now));
}
const readyToSettle = (now: Date) => {
  const finished = sql`(select count(*) from ${matchPlayers} as p where p.match_id = ${matches.id} and p.finished_at is not null)`;
  return and(isNull(matches.settledAt), or(lte(matches.closesAt, now), sql`${finished} + jsonb_array_length(${matches.leavers}) = ${matches.size}`));
};

async function settleMatch(tx: Conn, matchId: string, now: Date) {
  // Claiming the row first means two requests can't both pay out.
  const [match] = await tx.update(matches).set({ settledAt: now }).where(and(eq(matches.id, matchId), readyToSettle(now))).returning();
  if (!match) return;
  const rows = await tx
    .select({ userId: matchPlayers.userId, rating: players.rating, score: matchPlayers.score, ms: matchPlayers.ms, finishedAt: matchPlayers.finishedAt })
    .from(matchPlayers)
    .innerJoin(players, eq(players.userId, matchPlayers.userId))
    .where(eq(matchPlayers.matchId, matchId));
  const present: Entrant[] = rows.map(({ finishedAt, ...row }) => ({ ...row, finished: finishedAt !== null }));
  const gone: Entrant[] = match.leavers.map((leaver, i) => ({ ...leaver, userId: `left-${i}` }));
  const entrants = [...present, ...gone];
  // Nobody to beat means no win, and a match nobody finished has no result.
  if (entrants.length < 2 || entrants.every((entrant) => !entrant.finished)) return;
  if (gone.length) await tx.update(matches).set({ leavers: match.leavers.map((leaver, i) => ({ ...leaver, place: placeOf(gone[i], entrants) })) }).where(eq(matches.id, matchId));
  const changes = match.ranked ? ratingChanges(entrants) : new Map<string, number>();
  const week = weekOf(dayIn("UTC", now));
  for (const me of present) {
    const place = placeOf(me, entrants);
    const ratingChange = changes.get(me.userId) ?? null;
    await tx.update(matchPlayers).set({ place, ratingChange }).where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, me.userId)));
    if (!match.ranked) continue;
    const tier = await rollTier(tx, me.userId, week);
    await tx.update(players).set({ rating: sql`greatest(100, ${players.rating} + ${ratingChange ?? 0}::int)` }).where(eq(players.userId, me.userId));
    const points = leaguePoints(place, entrants.length, me.finished);
    await tx
      .insert(leagueWeeks)
      .values({ userId: me.userId, week, tier, points })
      .onConflictDoUpdate({ target: [leagueWeeks.userId, leagueWeeks.week], set: { points: sql`${leagueWeeks.points} + ${points}::int` } });
  }
}

/** Moves a player up or down once a new week has started. Last week's points can no longer change by then. */
export async function rollTier(db: Conn, userId: string, week: string): Promise<number> {
  const [me] = await db.select({ tier: players.tier, tierWeek: players.tierWeek }).from(players).where(eq(players.userId, userId));
  if (!me) return 0;
  if (me.tierWeek >= week) return me.tier;
  const standings = await db
    .select({ userId: leagueWeeks.userId, points: leagueWeeks.points })
    .from(leagueWeeks)
    .where(and(eq(leagueWeeks.week, me.tierWeek), eq(leagueWeeks.tier, me.tier)));
  const mine = standings.find((row) => row.userId === userId);
  const place = mine ? 1 + standings.filter((row) => row.points > mine.points).length : 0;
  const tier = mine ? nextTier(me.tier, place, standings.length, mine.points) : me.tier;
  await db.update(players).set({ tier, tierWeek: week }).where(and(eq(players.userId, userId), eq(players.tierWeek, me.tierWeek)));
  return tier;
}

// ---------- Leaderboards ----------

export interface BoardRow {
  name: string;
  value: number;
  /** Milliseconds, where time breaks ties. */
  ms?: number;
  isMe: boolean;
}
const BOARD_SIZE = 50;
const isMe = (userId: string) => sql<boolean>`${players.userId} = ${userId}::uuid`;
/** People who chose not to be listed still see their own row. */
const canSee = (userId: string) => or(players.listed, eq(players.userId, userId));

/** Effort this week across every kind of practice. With `podId`, only that pod. */
export async function effortBoard(db: Conn, userId: string, week: string, podId?: string): Promise<BoardRow[]> {
  const value = sql<number>`sum(${activityDays.points})::int`;
  return db
    .select({ name: players.name, value, isMe: isMe(userId) })
    .from(activityDays)
    .innerJoin(players, eq(players.userId, activityDays.userId))
    .where(and(
      gte(activityDays.day, week), lt(activityDays.day, addDays(week, 7)), gt(activityDays.points, 0),
      podId ? inArray(players.userId, db.select({ id: podMembers.userId }).from(podMembers).where(eq(podMembers.podId, podId))) : canSee(userId),
    ))
    .groupBy(players.userId, players.name)
    .orderBy(desc(value), asc(players.name))
    .limit(BOARD_SIZE);
}

/** Only people who have finished a ranked match, so the board isn't a list of 1000s. */
export async function ratingBoard(db: Conn, userId: string): Promise<BoardRow[]> {
  return db
    .select({ name: players.name, value: players.rating, isMe: isMe(userId) })
    .from(players)
    .where(and(canSee(userId), sql`exists (select 1 from ${matchPlayers} where ${matchPlayers.userId} = ${players.userId} and ${matchPlayers.ratingChange} is not null)`))
    .orderBy(desc(players.rating), asc(players.name))
    .limit(BOARD_SIZE);
}

export async function leagueBoard(db: Conn, userId: string, week: string, tier: number): Promise<BoardRow[]> {
  return db
    .select({ name: players.name, value: leagueWeeks.points, isMe: isMe(userId) })
    .from(leagueWeeks)
    .innerJoin(players, eq(players.userId, leagueWeeks.userId))
    .where(and(eq(leagueWeeks.week, week), eq(leagueWeeks.tier, tier), canSee(userId)))
    .orderBy(desc(leagueWeeks.points), asc(players.name))
    .limit(BOARD_SIZE);
}

/** Each player's best result in one game this week, practice included. */
export async function gameBoard(db: Conn, userId: string, game: GameId, difficulty: MatchSettings["difficulty"] | null, since: Date): Promise<BoardRow[]> {
  const best = db
    .selectDistinctOn([matchPlayers.userId], { userId: matchPlayers.userId, score: matchPlayers.score, ms: matchPlayers.ms })
    .from(matchPlayers)
    .innerJoin(matches, eq(matches.id, matchPlayers.matchId))
    .where(and(
      eq(matches.game, game), gte(matchPlayers.finishedAt, since), gt(matchPlayers.score, 0),
      difficulty ? sql`${matches.settings}->>'difficulty' = ${difficulty}` : undefined,
    ))
    .orderBy(matchPlayers.userId, desc(matchPlayers.score), asc(matchPlayers.ms))
    .as("best");
  return db
    .select({ name: players.name, value: best.score, ms: best.ms, isMe: isMe(userId) })
    .from(best)
    .innerJoin(players, eq(players.userId, best.userId))
    .where(canSee(userId))
    .orderBy(desc(best.score), asc(best.ms))
    .limit(BOARD_SIZE);
}

// ---------- Study pods ----------

export const POD_LIMIT = 10;

async function deletePodIfEmpty(tx: Conn, podId: string) {
  const [left] = await tx.select({ n: count() }).from(podMembers).where(eq(podMembers.podId, podId));
  if (left.n === 0) await tx.delete(pods).where(eq(pods.id, podId));
}

/** False when the learner is already in a pod. */
export async function createPod(db: Db, userId: string, needsVoice: boolean, now = new Date()): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [already] = await tx.select({ id: podMembers.podId }).from(podMembers).where(eq(podMembers.userId, userId));
    if (already) return false;
    const [pod] = await tx.insert(pods).values({ code: newCode(), needsVoice }).returning({ id: pods.id });
    await tx.insert(podMembers).values({ podId: pod.id, userId, joinedDay: await todayFor(tx, userId, now) });
    return true;
  });
}

export async function joinPod(db: Db, userId: string, code: string, now = new Date()): Promise<"joined" | "no_pod" | "full" | "in_a_pod"> {
  return db.transaction(async (tx) => {
    const [pod] = await tx.select({ id: pods.id }).from(pods).where(eq(pods.code, code)).for("update");
    if (!pod) return "no_pod";
    const members = await tx.select({ userId: podMembers.userId }).from(podMembers).where(eq(podMembers.podId, pod.id));
    if (members.some((member) => member.userId === userId)) return "joined";
    if (members.length >= POD_LIMIT) return "full";
    const added = await tx
      .insert(podMembers)
      .values({ podId: pod.id, userId, joinedDay: await todayFor(tx, userId, now) })
      .onConflictDoNothing()
      .returning({ podId: podMembers.podId });
    return added.length ? "joined" : "in_a_pod";
  });
}

export async function leavePod(db: Conn, userId: string) {
  await db.transaction(async (tx) => {
    // Locked first, as in joinPod: otherwise someone joining right now could be deleted along with an "empty" pod.
    await tx.select({ id: pods.id }).from(pods).innerJoin(podMembers, eq(podMembers.podId, pods.id)).where(eq(podMembers.userId, userId)).for("update", { of: pods });
    const [left] = await tx.delete(podMembers).where(eq(podMembers.userId, userId)).returning({ podId: podMembers.podId });
    if (!left) return;
    await tx.delete(storyLines).where(and(eq(storyLines.podId, left.podId), eq(storyLines.userId, userId)));
    await deletePodIfEmpty(tx, left.podId);
  });
}

export async function getPod(db: Conn, userId: string, now = new Date()) {
  const [pod] = await db
    .select({ id: pods.id, code: pods.code, needsVoice: pods.needsVoice })
    .from(pods)
    .innerJoin(podMembers, eq(podMembers.podId, pods.id))
    .where(eq(podMembers.userId, userId));
  if (!pod) return null;
  const members = await db
    .select({ userId: podMembers.userId, name: players.name, joinedDay: podMembers.joinedDay, zone: users.timeZone })
    .from(podMembers)
    .innerJoin(players, eq(players.userId, podMembers.userId))
    .innerJoin(users, eq(users.id, podMembers.userId))
    .where(eq(podMembers.podId, pod.id))
    .orderBy(asc(podMembers.joinedDay), asc(players.name));
  const days = await db.select().from(activityDays).where(inArray(activityDays.userId, members.map((member) => member.userId)));
  const met = (row: (typeof days)[number]) => row.points >= DAILY_GOAL && (!pod.needsVoice || row.spokeUp);
  const daysOf = (id: string) => days.filter((row) => row.userId === id);
  return {
    ...pod,
    streak: podStreak(
      members.map((member) => ({
        joinedDay: member.joinedDay, today: dayIn(member.zone, now), goalDays: new Set(daysOf(member.userId).filter(met).map((row) => row.day)),
      })),
    ),
    members: members.map((member) => {
      const today = daysOf(member.userId).find((row) => row.day === dayIn(member.zone, now));
      return { name: member.name, isMe: member.userId === userId, points: today?.points ?? 0, spokeUp: today?.spokeUp ?? false, done: today ? met(today) : false };
    }),
  };
}
export type Pod = NonNullable<Awaited<ReturnType<typeof getPod>>>;

export const STORY_LIVES = 3;
export const STORY_LENGTH = 12;

/** The relay story the pod is on. Finished or lost stories make way for the next one. */
export async function getStory(db: Conn, userId: string, podId: string) {
  const [latest] = await db.select({ story: max(storyLines.story) }).from(storyLines).where(eq(storyLines.podId, podId));
  const story = latest?.story ?? 1;
  const rows = await db
    .select({ id: storyLines.id, userId: storyLines.userId, name: players.name, text: storyLines.text })
    .from(storyLines)
    .innerJoin(players, eq(players.userId, storyLines.userId))
    .where(and(eq(storyLines.podId, podId), eq(storyLines.story, story)))
    .orderBy(asc(storyLines.createdAt));
  const lines = rows.filter((row) => row.text !== null);
  const lives = Math.max(0, STORY_LIVES - (rows.length - lines.length));
  return {
    story, lives,
    lines: lines.map((row) => ({ id: row.id, name: row.name, isMe: row.userId === userId, text: row.text as string })),
    over: lives === 0 || lines.length >= STORY_LENGTH,
    myTurn: lines.at(-1)?.userId !== userId,
  };
}

/** Saves an accepted line, or null for a miss that costs the pod a life. False when it was no longer their turn. */
export async function addStoryLine(db: Db, userId: string, podId: string, story: number, text: string | null): Promise<boolean> {
  return db.transaction(async (tx) => {
    const [pod] = await tx
      .select({ id: pods.id })
      .from(pods)
      .innerJoin(podMembers, and(eq(podMembers.podId, pods.id), eq(podMembers.userId, userId)))
      .where(eq(pods.id, podId))
      .for("update", { of: pods });
    if (!pod) return false;
    const current = await getStory(tx, userId, podId);
    const target = current.over ? current.story + 1 : current.story;
    if (target !== story || (!current.over && !current.myTurn)) return false;
    await tx.insert(storyLines).values({ podId, userId, story, text });
    return true;
  });
}

// ---------- Coin goals ----------

/** Takes the stake and joins everyone starting the same length on the same day. */
export async function makePledge(db: Db, userId: string, days: number, stake: number, now = new Date()): Promise<"ok" | "active" | "coins"> {
  return db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const [active] = await tx.select({ id: pledges.id }).from(pledges).where(and(eq(pledges.userId, userId), isNull(pledges.settledAt)));
    if (active) return "active";
    const paid = await tx.update(users).set({ coins: sql`${users.coins} - ${stake}::int` }).where(and(eq(users.id, userId), gte(users.coins, stake))).returning({ id: users.id });
    if (paid.length === 0) return "coins";
    await tx.insert(pledges).values({ userId, days, stake, startDay: addDays(await todayFor(tx, userId, now), 1) });
    return "ok";
  });
}

/** Settles pools whose last day is over in every time zone. */
export async function settlePledges(db: Db, now = new Date()) {
  const utcDay = dayIn("UTC", now);
  // Two days' slack: one for the calendar, one for people west of UTC.
  const ended = sql`${pledges.startDay} + ${pledges.days} + 1 <= ${utcDay}::date`;
  const pools = await db.selectDistinct({ startDay: pledges.startDay, days: pledges.days }).from(pledges).where(and(isNull(pledges.settledAt), ended));
  for (const pool of pools) {
    await db.transaction(async (tx) => {
      const rows = await tx
        .select()
        .from(pledges)
        .where(and(eq(pledges.startDay, pool.startDay), eq(pledges.days, pool.days), isNull(pledges.settledAt)))
        .for("update");
      if (rows.length === 0) return;
      const results = [];
      for (const row of rows) {
        const [met] = await tx
          .select({ n: count() })
          .from(activityDays)
          .where(and(
            eq(activityDays.userId, row.userId), gte(activityDays.day, row.startDay), lt(activityDays.day, addDays(row.startDay, row.days)), gte(activityDays.points, DAILY_GOAL),
          ));
        results.push({ id: row.id, stake: row.stake, kept: met.n >= row.days });
      }
      const pot = splitPot(results);
      for (const row of rows) {
        const payout = pot.get(row.id) ?? 0;
        await tx.update(pledges).set({ kept: results.find((result) => result.id === row.id)?.kept ?? false, payout, settledAt: now }).where(eq(pledges.id, row.id));
        if (payout) await tx.update(users).set({ coins: sql`${users.coins} + ${payout}::int` }).where(eq(users.id, row.userId));
      }
    });
  }
}

export async function myPledge(db: Conn, userId: string) {
  const [row] = await db.select().from(pledges).where(eq(pledges.userId, userId)).orderBy(desc(pledges.createdAt)).limit(1);
  if (!row) return null;
  const [[pool], [met]] = await Promise.all([
    db
      .select({ people: count(), coins: sql<number>`sum(${pledges.stake})::int` })
      .from(pledges)
      .where(and(eq(pledges.startDay, row.startDay), eq(pledges.days, row.days))),
    db
      .select({ n: count() })
      .from(activityDays)
      .where(and(eq(activityDays.userId, userId), gte(activityDays.day, row.startDay), lt(activityDays.day, addDays(row.startDay, row.days)), gte(activityDays.points, DAILY_GOAL))),
  ]);
  return { startDay: row.startDay, days: row.days, stake: row.stake, kept: row.kept, payout: row.payout, settled: row.settledAt !== null, daysMet: met.n, people: pool.people, pot: pool.coins };
}
