"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getUserId, supabaseServer } from "@/lib/auth";
import { GOAL_IDS, GOALS } from "@/lib/content/goals";
import { findItem, itemsForRegion, MISSIONS } from "@/lib/content/missions";
import { getDb } from "@/lib/db/client";
import {
  addEvents, deleteContext, deleteLearner, getLearner, gradeCards, saveMission, saveOnboarding, updatePedagogy, type NewEvent,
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
  const scaffoldingDelta = score === null ? 0 : score >= EASE_OFF_ABOVE ? -1 : score < ADD_HELP_BELOW ? 1 : 0;
  await updatePedagogy(db, userId, { scaffoldingDelta });
  return { accuracy: score };
}

const reviewSchema = z.array(z.object({ itemId: z.string().max(60), remembered: z.boolean() })).min(1).max(20);

export async function completeReview(input: z.input<typeof reviewSchema>): Promise<void> {
  const userId = await requireUser();
  const results = reviewSchema.parse(input).filter((result) => findItem(result.itemId));
  await gradeCards(await getDb(), userId, new Map(results.map((r) => [r.itemId, r.remembered])));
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

export async function sendSignInLink(_: { message: string } | null, formData: FormData): Promise<{ message: string }> {
  const email = z.email().safeParse(formData.get("email"));
  if (!email.success) return { message: "Enter a full email address, like maya@example.com." };
  const supabase = await supabaseServer();
  if (!supabase) return { message: "Sign-in isn't set up on this server." };
  // A fixed site URL: building this from the Host header would let an attacker redirect sign-in links.
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOtp({ email: email.data, options: { emailRedirectTo: `${site}/auth/callback` } });
  if (error) {
    console.error("Sign-in link failed", error.message);
    return { message: "The link couldn't be sent. Wait a minute and try again." };
  }
  return { message: "Check your email for a sign-in link." };
}

export async function signOut(): Promise<void> {
  await (await supabaseServer())?.auth.signOut();
  redirect("/login");
}
