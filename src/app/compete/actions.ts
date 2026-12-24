"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fastModel, isAiConfigured } from "@/lib/ai/provider";
import { allow } from "@/lib/api/guard";
import { isSpeechScored } from "@/lib/audio/stt";
import { getUserId } from "@/lib/auth";
import { isPublicName } from "@/lib/compete/names";
import { presentMatch, type MatchView } from "@/lib/compete/present";
import { isTimeZone, PLEDGE_DAYS, STAKES } from "@/lib/compete/rules";
import { DIFFICULTIES, DIRECTIONS, GAME_INFO, GAMES, PHRASES, RANKED_GAME, SIZES } from "@/lib/compete/types";
import { BADGES } from "@/lib/content/badges";
import { getDb } from "@/lib/db/client";
import {
  addStoryLine, awardBadges, createPod, findMatch, getMatch, getPlayer, getPod, getStory, joinMatchByCode, joinPlay, joinPod, leavePlay, leavePod,
  makePledge, moveInMatch, recordVisit, sayPhrase, setListed, settleMatches, settlePledges,
} from "@/lib/db/repo";
import { checkStoryLine, MAX_STORY_LINE } from "@/lib/story";

/** Every action here can be called by anyone with a login, so each one checks its own input. */
async function requireUser(): Promise<string> {
  const userId = await getUserId();
  if (!userId) redirect("/login");
  return userId;
}
async function requirePlayer() {
  const userId = await requireUser();
  const db = await getDb();
  if (!(await getPlayer(db, userId))) redirect("/compete");
  return { db, userId };
}
type Message = { message: string };
const SLOW_DOWN: Message = { message: "That's a lot at once. Wait a minute and try again." };

/** Runs once per visit. Records the day, finishes anything that ran out of time, and returns new badge names. */
export async function checkInToday(timeZone: string): Promise<string[]> {
  const userId = await requireUser();
  const zone = z.string().max(64).refine(isTimeZone).parse(timeZone);
  const db = await getDb();
  await recordVisit(db, userId, zone);
  await settleMatches(db);
  await settlePledges(db);
  const fresh = await awardBadges(db, userId);
  return BADGES.filter((badge) => fresh.includes(badge.id)).map((badge) => badge.title);
}

export async function joinGames(_: Message | null, form: FormData): Promise<Message> {
  const userId = await requireUser();
  const name = z.string().refine(isPublicName).safeParse(form.get("name"));
  if (!name.success) return { message: "Pick one of the names." };
  const db = await getDb();
  if (!(await joinPlay(db, userId, name.data, form.get("listed") === "on")) && !(await getPlayer(db, userId))) {
    return { message: "Someone just took that name. Pick another." };
  }
  revalidatePath("/compete", "layout");
  return { message: "" };
}

export async function changeListed(on: boolean): Promise<void> {
  const { db, userId } = await requirePlayer();
  await setListed(db, userId, z.boolean().parse(on));
  revalidatePath("/compete", "layout");
}

export async function leaveGames(): Promise<void> {
  const userId = await requireUser();
  await leavePlay(await getDb(), userId);
  revalidatePath("/compete", "layout");
  redirect("/compete");
}

const matchSchema = z.object({
  game: z.enum(GAMES),
  difficulty: z.enum(DIFFICULTIES),
  direction: z.enum(DIRECTIONS),
  size: z.number().refine((n) => (SIZES as readonly number[]).includes(n)),
  ranked: z.boolean(),
  withFriends: z.boolean(),
});
export type MatchInput = z.input<typeof matchSchema>;

export async function startMatch(input: MatchInput): Promise<Message> {
  const { db, userId } = await requirePlayer();
  if (!allow(`match:${userId}`, 20)) return SLOW_DOWN;
  const { game, difficulty, direction, size, ranked, withFriends } = matchSchema.parse(input);
  if (game === "shadow" && !isSpeechScored()) return { message: "Speaking games need a speech service, and none is set up." };
  // Games that ignore a setting shouldn't split players into separate queues by it.
  const settings = GAME_INFO[game].directed ? { difficulty, direction } : ({ difficulty: "steady", direction: "both" } as const);
  const id = await findMatch(db, userId, { game, settings, size, ranked: ranked && game === RANKED_GAME, withFriends: withFriends && size > 1 });
  redirect(`/compete/match/${id}`);
}

const codeSchema = z.string().trim().toUpperCase().regex(/^[A-Z2-9]{8}$/);

export async function joinWithCode(_: Message | null, form: FormData): Promise<Message> {
  const { db, userId } = await requirePlayer();
  if (!allow(`code:${userId}`, 10)) return SLOW_DOWN;
  const code = codeSchema.safeParse(form.get("code"));
  const id = code.success ? await joinMatchByCode(db, userId, code.data) : null;
  if (!id) return { message: "That code didn't work. The match may be full or over." };
  redirect(`/compete/match/${id}`);
}

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("tick") }),
  z.object({ type: z.literal("answer"), value: z.string().max(200) }),
  z.object({ type: z.literal("step"), steps: z.union([z.literal(1), z.literal(2), z.literal(3)]) }),
  z.object({ type: z.literal("flip"), card: z.number().int().min(0).max(40) }),
  z.object({ type: z.literal("pair"), left: z.number().int().min(0).max(20), right: z.number().int().min(0).max(20) }),
  z.object({ type: z.literal("place"), tile: z.number().int().min(0).max(20) }),
  z.object({ type: z.literal("guess"), word: z.string().max(20) }),
  z.object({ type: z.literal("letter"), letter: z.string().max(2) }),
]);

export async function playMove(matchId: string, input: z.input<typeof actionSchema>): Promise<MatchView | null> {
  const { db, userId } = await requirePlayer();
  const id = z.uuid().parse(matchId);
  const move = actionSchema.parse(input);
  const state = await moveInMatch(db, userId, id, move.type === "start" ? "start" : move);
  if (state?.finishedAt) await awardBadges(db, userId);
  const match = await getMatch(db, userId, id);
  return match && presentMatch(match);
}

export async function refreshMatch(matchId: string): Promise<MatchView | null> {
  const { db, userId } = await requirePlayer();
  await settleMatches(db);
  const match = await getMatch(db, userId, z.uuid().parse(matchId));
  return match && presentMatch(match);
}

export async function sayInMatch(matchId: string, phrase: string): Promise<MatchView | null> {
  const { db, userId } = await requirePlayer();
  const id = z.uuid().parse(matchId);
  await sayPhrase(db, userId, id, z.enum(PHRASES.map((entry) => entry.id)).parse(phrase));
  await settleMatches(db); // the match may have closed while the page was open
  const match = await getMatch(db, userId, id);
  return match && presentMatch(match);
}

export async function startPod(_: Message | null, form: FormData): Promise<Message> {
  const { db, userId } = await requirePlayer();
  await createPod(db, userId, form.get("voice") === "on" && isSpeechScored());
  revalidatePath("/compete/pod");
  return { message: "" };
}

export async function joinPodWithCode(_: Message | null, form: FormData): Promise<Message> {
  const { db, userId } = await requirePlayer();
  if (!allow(`code:${userId}`, 10)) return SLOW_DOWN;
  const code = codeSchema.safeParse(form.get("code"));
  const result = code.success ? await joinPod(db, userId, code.data) : "no_pod";
  if (result === "no_pod") return { message: "That code didn't match a pod." };
  if (result === "full") return { message: "That pod is full." };
  if (result === "in_a_pod") return { message: "You're already in a pod. Leave it first." };
  revalidatePath("/compete/pod");
  return { message: "" };
}

export async function quitPod(): Promise<void> {
  const { db, userId } = await requirePlayer();
  await leavePod(db, userId);
  revalidatePath("/compete/pod");
}

export async function writeStoryLine(_: Message | null, form: FormData): Promise<Message> {
  const { db, userId } = await requirePlayer();
  if (!allow(`story:${userId}`, 6)) return SLOW_DOWN;
  if (!isAiConfigured()) return { message: "The story needs an AI key to check lines." };
  const text = z.string().trim().min(2).max(MAX_STORY_LINE).safeParse(form.get("line"));
  if (!text.success) return { message: `Write a line of up to ${MAX_STORY_LINE} characters.` };
  const pod = await getPod(db, userId);
  if (!pod) return { message: "Join a pod first." };
  const current = await getStory(db, userId, pod.id);
  if (!current.over && !current.myTurn) return { message: "Someone else goes next." };
  const story = current.over ? current.story + 1 : current.story;

  let check;
  try {
    check = await checkStoryLine(fastModel, current.over ? [] : current.lines.map((line) => line.text), text.data);
  } catch (error) {
    console.error("Story check failed", error);
    return { message: "The line couldn't be checked. Try again. No life lost." };
  }
  if (check.verdict === "not_allowed") return { message: "That line can't go in the story. Try something else." };
  if (check.verdict === "brazilian") return { message: `${check.reason} Change it and try again. No life lost.` };
  const saved = await addStoryLine(db, userId, pod.id, story, check.verdict === "ok" ? text.data : null);
  revalidatePath("/compete/pod");
  if (!saved) return { message: "Someone got there first. Read their line, then wait for your turn." };
  if (check.verdict === "ok") return { message: "Added." };
  return { message: `The pod lost a life. ${check.reason}${check.corrected ? ` Try: ${check.corrected}` : ""}` };
}

const pledgeSchema = z.object({ days: z.coerce.number(), stake: z.coerce.number() });

export async function startPledge(_: Message | null, form: FormData): Promise<Message> {
  const userId = await requireUser();
  const { days, stake } = pledgeSchema.parse({ days: form.get("days"), stake: form.get("stake") });
  if (!(PLEDGE_DAYS as readonly number[]).includes(days) || !(STAKES as readonly number[]).includes(stake)) return { message: "Pick a length and a stake." };
  const result = await makePledge(await getDb(), userId, days, stake);
  revalidatePath("/compete/goals");
  if (result === "active") return { message: "You already have a goal running." };
  if (result === "coins") return { message: "You don't have enough coins for that stake." };
  return { message: "" };
}
