"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUserId } from "@/lib/auth";
import { findBankEntry } from "@/lib/content/bank";
import { AVATAR_IDS, type AvatarId } from "@/lib/content/assets";
import { GOAL_IDS, GOALS } from "@/lib/content/goals";
import { LOOM_CARDS } from "@/lib/content/loom";
import { findLesson } from "@/lib/content/lessons";
import { findItem, itemsForRegion, MISSIONS } from "@/lib/content/missions";
import { findDominoSet } from "@/lib/content/tiles";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import { getDb } from "@/lib/db/client";
import {
  addEffort, addEvents, awardBadges, bringBack, deleteContext, deleteLearner, getLearner, gradeCards, saveMission, saveOnboarding, saveStudy, updatePedagogy, updateProfile, type NewEvent,
} from "@/lib/db/repo";
import { CEFR_LEVELS, missionTypeSchema, regionSchema, STYLES, TIMELINES } from "@/lib/domain";
import { accuracy, isSpoken } from "@/lib/game/engine";
import { ACTIVITY_KINDS } from "@/lib/game/types";
import type { Recall } from "@/lib/session/srs";

async function requireUser(): Promise<string> {
  const userId = await getUserId();
  if (!userId) redirect("/login");
  return userId;
}

const onboardingSchema = z.object({
  region: regionSchema,
  cefr: z.enum(CEFR_LEVELS),
  timeline: z.enum(TIMELINES),
  style: z.enum(STYLES),
  goals: z.array(z.enum(GOAL_IDS)).min(1).max(GOALS.length),
  interest: z.string().trim().max(200).optional(),
});
export type OnboardingInput = z.input<typeof onboardingSchema>;

export async function completeOnboarding(input: OnboardingInput): Promise<void> {
  const userId = await requireUser();
  const { goals, interest, ...rest } = onboardingSchema.parse(input);
  const goalFacts = GOALS.filter((goal) => goals.includes(goal.id)).map((goal) => goal.fact);
  await saveOnboarding(await getDb(), userId, { ...rest, goalFacts, interest: interest || undefined });
  redirect("/");
}

const missionResultSchema = z.object({
  missionType: missionTypeSchema,
  rounds: z
    .array(
      z.object({
        kind: z.enum(ACTIVITY_KINDS),
        itemIds: z.array(z.string().max(60)).min(1).max(6),
        score: z.union([z.literal(0), z.literal(0.5), z.literal(1)]).nullable(),
        selfRated: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(30),
  replayedItemIds: z.array(z.string().max(60)).max(60),
});
export type MissionResultInput = z.input<typeof missionResultSchema>;

const EASE_OFF_ABOVE = 0.9;
const ADD_HELP_BELOW = 0.6;

/** Saves the game, schedules spaced recall for its items, and adjusts how much help comes next. */
export async function completeMission(input: MissionResultInput): Promise<{ accuracy: number | null }> {
  const userId = await requireUser();
  const { missionType, rounds, replayedItemIds } = missionResultSchema.parse(input);
  const db = await getDb();
  const learner = await getLearner(db, userId);
  if (!learner) redirect("/onboarding");

  const allowed = new Set(itemsForRegion(MISSIONS[missionType], learner.selectedRegion).map((item) => item.id));
  if (rounds.some((round) => round.itemIds.some((id) => !allowed.has(id)))) throw new Error("Unknown mission item");

  const recalled = new Map<string, Recall>();
  const events: NewEvent[] = [];
  for (const round of rounds) {
    if (round.score === null) continue;
    for (const id of round.itemIds) {
      // One miss outweighs any hit. Saying the word outweighs picking it.
      if (round.score < 1 || recalled.get(id) === false) recalled.set(id, false);
      else if (isSpoken(round.kind)) recalled.set(id, true);
      else recalled.set(id, recalled.get(id) ?? "recognized");
    }
    if (round.score < 1) {
      for (const id of round.itemIds) {
        events.push({
          eventType: isSpoken(round.kind) ? "pronunciation_miss" : "recognition_miss",
          conceptTag: id,
          correctionOrNote: findItem(id)?.phrase,
        });
      }
    }
  }
  for (const id of new Set(replayedItemIds)) if (allowed.has(id)) events.push({ eventType: "audio_replay", conceptTag: id });

  const score = accuracy(rounds.map((round) => round.score));
  await saveMission(db, userId, { missionType, region: learner.selectedRegion, rounds, accuracy: score });
  await gradeCards(db, userId, recalled);
  await addEvents(db, userId, events);
  // Skipped rounds earn nothing. Speaking without a scoring service does: they recorded it and listened back.
  const speaking = rounds.filter((round) => isSpoken(round.kind) && (round.score !== null || round.selfRated)).length;
  const reading = rounds.filter((round) => !isSpoken(round.kind) && round.score !== null).length;
  await addEffort(db, userId, { speaking, reading });
  await awardBadges(db, userId);
  const scaffoldingDelta = score === null ? 0 : score >= EASE_OFF_ABOVE ? -1 : score < ADD_HELP_BELOW ? 1 : 0;
  await updatePedagogy(db, userId, { scaffoldingDelta });
  return { accuracy: score };
}

const reviewSchema = z.array(z.object({ itemId: z.string().max(60), remembered: z.boolean() })).min(1).max(20);

export async function completeReview(input: z.input<typeof reviewSchema>): Promise<void> {
  const userId = await requireUser();
  const results = reviewSchema.parse(input).filter((result) => findItem(result.itemId));
  const db = await getDb();
  await gradeCards(db, userId, new Map(results.map((r) => [r.itemId, r.remembered])));
  await addEffort(db, userId, { cards: results.length });
}

const loomResults = z.array(z.object({
  id: z.string().refine(id => LOOM_CARDS.some(card => card.id === id)),
  remembered: z.boolean(),
})).length(7).refine(rows => new Set(rows.map(row => row.id)).size === 7);

export async function saveLoomCards(input: z.input<typeof loomResults>) {
  const userId = await requireUser();
  const results = loomResults.parse(input);
  await gradeCards(await getDb(), userId, new Map(results.map(row => [row.id, row.remembered])));
}

const lessonResultSchema = z.object({
  lessonId: z.string().max(60),
  scores: z.array(z.union([z.literal(0), z.literal(0.5), z.literal(1)])).min(1).max(10),
});

/** Saves the practice score. A miss tells the tutor which pattern needs work. */
export async function completeLesson(input: z.input<typeof lessonResultSchema>): Promise<void> {
  const userId = await requireUser();
  const { lessonId, scores } = lessonResultSchema.parse(input);
  const lesson = findLesson(lessonId);
  if (!lesson || lesson.practice.length !== scores.length) throw new Error("Unknown lesson result");
  const db = await getDb();
  await saveStudy(db, userId, { kind: "lesson", itemId: lessonId, score: scores.reduce<number>((sum, score) => sum + score, 0) / scores.length });
  if (scores.some((score) => score < 1)) {
    await addEvents(db, userId, [{ eventType: "grammar_error", conceptTag: lessonId, correctionOrNote: lesson.pattern }]);
    await updatePedagogy(db, userId, {});
  }
}

const studySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("story"), itemId: z.string().max(60), firstTry: z.boolean() }),
  z.object({ kind: z.literal("writing"), itemId: z.string().max(60), firstTry: z.null() }),
]);

/** Marks a story or a short message as done. What the learner wrote is never sent here. */
export async function completeStudy(input: z.input<typeof studySchema>): Promise<void> {
  const userId = await requireUser();
  const { kind, itemId, firstTry } = studySchema.parse(input);
  if (!(kind === "story" ? findStory(itemId) : findWriting(itemId))) throw new Error("Unknown study item");
  await saveStudy(await getDb(), userId, { kind, itemId, score: firstTry === null ? null : firstTry ? 1 : 0.5 });
}

const tileResultSchema = z.discriminatedUnion("game", [
  z.object({ game: z.literal("pairs"), itemIds: z.array(z.string().max(80)).min(1).max(20) }),
  z.object({
    game: z.literal("bank"),
    results: z.array(z.object({ id: z.string().max(80), recall: z.union([z.boolean(), z.literal("seen")]) })).min(1).max(20),
  }),
  z.object({ game: z.literal("dominoes"), setId: z.string().max(60) }),
]);
export type TileResult = z.input<typeof tileResultSchema>;

/**
 * Card and tile games are for practice, so only repeated misses are kept: a word comes back for review,
 * and a grammar pattern goes on the list of things to work on. Bank words are the exception: every result,
 * except in the sprint, sets when that word comes up again. They have their own queue, so picking a tile never counts as progress
 * on the words the missions teach.
 */
export async function saveTileResult(input: TileResult): Promise<void> {
  const userId = await requireUser();
  const miss = tileResultSchema.parse(input);
  const db = await getDb();
  if (miss.game === "pairs") return bringBack(db, userId, miss.itemIds.filter((id) => findItem(id)));
  if (miss.game === "bank") {
    const known = miss.results.filter(({ id }) => findBankEntry(id));
    return gradeCards(db, userId, new Map(known.map(({ id, recall }) => [id, recall])));
  }
  const lesson = findLesson(findDominoSet(miss.setId)?.lesson ?? "");
  if (!lesson) throw new Error("Unknown domino set");
  await addEvents(db, userId, [{ eventType: "grammar_error", conceptTag: lesson.id, correctionOrNote: lesson.pattern }]);
  await updatePedagogy(db, userId, {});
}

const lookupSchema = z.array(z.string().trim().min(1).max(60)).max(40);

export async function recordLookups(words: string[]): Promise<void> {
  const userId = await requireUser();
  const unique = [...new Set(lookupSchema.parse(words))];
  const db = await getDb();
  await addEvents(db, userId, unique.map((word) => ({ eventType: "lookup" as const, conceptTag: word })));
  await updatePedagogy(db, userId, {});
}

export async function forgetFact(formData: FormData): Promise<void> {
  const userId = await requireUser();
  await deleteContext(await getDb(), userId, z.uuid().parse(formData.get("id")));
  revalidatePath("/notes");
}

export async function eraseMyData(): Promise<void> {
  const userId = await requireUser();
  await deleteLearner(await getDb(), userId);
  redirect("/onboarding");
}

const nameSchema = z.string().trim().max(60);

export async function saveDisplayName(_: { message: string } | null, form: FormData): Promise<{ message: string }> {
  const userId = await requireUser();
  const name = nameSchema.safeParse(form.get("name"));
  if (!name.success) return { message: "Use up to 60 characters." };
  await updateProfile(await getDb(), userId, { displayName: name.data || null });
  revalidatePath("/", "layout");
  return { message: "Saved." };
}

const avatarSchema = z.enum(AVATAR_IDS);

export async function saveAvatar(avatar: AvatarId): Promise<{ message: string }> {
  const userId = await requireUser();
  const parsed = avatarSchema.safeParse(avatar);
  if (!parsed.success) return { message: "Pick one of the built-in avatars." };
  await updateProfile(await getDb(), userId, { avatar: parsed.data });
  revalidatePath("/profile");
  return { message: "Avatar saved." };
}

/** When off, the tutor still replies but nothing from the conversation is kept. */
export async function setTutorNotes(on: boolean): Promise<void> {
  const userId = await requireUser();
  await updateProfile(await getDb(), userId, { saveTutorNotes: z.boolean().parse(on) });
  revalidatePath("/settings");
}
