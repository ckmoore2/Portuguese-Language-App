import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { presentMatch } from "@/lib/compete/present";
import { DAY_MS } from "@/lib/compete/rules";
import type { MatchSettings } from "@/lib/compete/types";
import { connectLocal, type Db } from "@/lib/db/client";
import {
  addEffort, addStoryLine, awardBadges, badgeProgress, createPod, dailySummary, deleteLearner, effortBoard, exportLearner, findMatch, gameBoard, getMatch, getPlayer,
  getPod, getStory, joinMatchByCode, joinPlay, joinPod, leagueBoard, leavePlay, leavePod, makePledge, moveInMatch, myMatches, myPledge, ratingBoard, recordVisit,
  recordVoiceCheckIn, rollTier, saveOnboarding, setListed, settleMatches, settlePledges, type MatchRequest,
} from "@/lib/db/repo";
import { players } from "@/lib/db/schema";

const id = (letter: string) => `00000000-0000-4000-8000-00000000000${letter}`;
const [ANA, BEN, CAM, DEE] = ["a", "b", "c", "d"].map(id);
const NAMES = new Map([[ANA, "Galo Azul 101"], [BEN, "Lince Veloz 102"], [CAM, "Farol Feliz 103"], [DEE, "Barco Verde 104"]]);
const MONDAY = new Date("2026-12-21T12:00:00Z");
const later = (ms: number) => new Date(MONDAY.getTime() + ms);
const settings: MatchSettings = { difficulty: "starter", direction: "both" };
const ranked: MatchRequest = { game: "sprint", settings, size: 2, ranked: true, withFriends: false };

let db: Db;
beforeAll(async () => {
  db = await connectLocal();
  for (const user of NAMES.keys()) {
    await saveOnboarding(db, user, { region: "porto", cefr: "A0", timeline: "exploring", style: "examples", goalFacts: [] });
    expect(await joinPlay(db, user, NAMES.get(user)!, true, MONDAY)).toBe(true);
  }
});

/** Plays a sprint with `right` correct answers, then lets the clock run out. */
async function sprint(user: string, matchId: string, right: number, at = MONDAY) {
  let state = await moveInMatch(db, user, matchId, "start", at);
  for (let i = 0; i < right; i++) state = await moveInMatch(db, user, matchId, { type: "answer", value: state!.question!.answer }, new Date(at.getTime() + (i + 1) * 1000));
  return moveInMatch(db, user, matchId, { type: "tick" }, new Date(at.getTime() + 61_000));
}

describe("matches", () => {
  it("won't give two people one name", async () => {
    await saveOnboarding(db, id("e"), { region: "porto", cefr: "A0", timeline: "exploring", style: "examples", goalFacts: [] });
    expect(await joinPlay(db, id("e"), "Galo Azul 101", true)).toBe(false);
    expect(await getPlayer(db, id("e"))).toBeNull();
  });

  it("pairs two people, scores them, and moves ratings and league points once", async () => {
    const first = await findMatch(db, ANA, ranked, MONDAY);
    expect(await findMatch(db, ANA, ranked, MONDAY)).toBe(first); // no swapping for easier questions
    expect(await findMatch(db, BEN, ranked, MONDAY)).toBe(first);
    expect(await findMatch(db, CAM, ranked, MONDAY)).not.toBe(first); // full
    expect(await getMatch(db, CAM, first)).toBeNull();
    expect(await moveInMatch(db, CAM, first, "start", MONDAY)).toBeNull();

    await sprint(ANA, first, 5);
    expect((await getMatch(db, ANA, first))!.match.settledAt).toBeNull();
    await sprint(BEN, first, 2);
    await settleMatches(db, later(120_000));
    const { entrants, match } = (await getMatch(db, BEN, first))!;
    expect(match.settledAt).not.toBeNull();
    expect(entrants).toMatchObject([{ name: "Galo Azul 101", isMe: false, place: 1, ratingChange: 16 }, { name: "Lince Veloz 102", isMe: true, place: 2, ratingChange: -16 }]);
    expect([(await getPlayer(db, ANA))!.rating, (await getPlayer(db, BEN))!.rating]).toEqual([1016, 984]);
    expect((await leagueBoard(db, ANA, "2026-12-21", 0)).map((row) => row.value)).toEqual([30, 5]);
    expect((await ratingBoard(db, BEN)).map((row) => [row.name, row.isMe])).toEqual([["Galo Azul 101", false], ["Lince Veloz 102", true]]);
  });

  it("shows other players nothing but names and results", async () => {
    const [{ id: matchId }] = await myMatches(db, BEN);
    const view = JSON.stringify(presentMatch((await getMatch(db, BEN, matchId))!));
    expect(view).not.toContain(ANA);
    expect(view).not.toMatch(/userId|seed|"question":\{[^}]*answer/);
  });

  it("closes a match nobody joined without a win, and lets no-shows lose", async () => {
    const [open] = await myMatches(db, CAM);
    await sprint(CAM, open.id, 3);
    await settleMatches(db, later(25 * 3_600_000));
    expect((await getMatch(db, CAM, open.id))!.entrants).toMatchObject([{ place: null, ratingChange: null }]);

    const casual = { ...ranked, ranked: false, withFriends: true, size: 4 };
    const invited = await findMatch(db, CAM, casual, MONDAY);
    const { code } = (await getMatch(db, CAM, invited))!.match;
    expect(await joinMatchByCode(db, DEE, "WRONGAAA", MONDAY)).toBeNull();
    expect(await joinMatchByCode(db, DEE, code!, MONDAY)).toBe(invited);
    await sprint(DEE, invited, 1);
    await settleMatches(db, later(25 * 3_600_000));
    expect((await getMatch(db, DEE, invited))!.entrants).toMatchObject([{ place: 2, finished: false, ratingChange: null }, { place: 1, finished: true }]);
  });

  it("matches people of similar rating first, then looks wider as a match waits", async () => {
    const request = { ...ranked, settings: { ...settings, difficulty: "sharp" as const } };
    await db.update(players).set({ rating: 1500 }).where(eq(players.userId, DEE));
    const strong = await findMatch(db, DEE, request, MONDAY);
    const even = await findMatch(db, ANA, request, MONDAY);
    expect(even).not.toBe(strong);
    expect(await findMatch(db, BEN, request, MONDAY)).toBe(even);
    expect(await findMatch(db, CAM, request, later(10 * 3_600_000))).toBe(strong); // 500 apart, but ten hours in
    await db.update(players).set({ rating: 1000 }).where(eq(players.userId, DEE));
  });

  it("keeps people who opt out off leaderboards, except for themselves", async () => {
    await setListed(db, ANA, false);
    const since = new Date(Date.now() - 400 * DAY_MS);
    expect((await gameBoard(db, BEN, "sprint", "starter", since)).map((row) => row.name)).not.toContain("Galo Azul 101");
    expect((await gameBoard(db, ANA, "sprint", "starter", since))[0]).toMatchObject({ name: "Galo Azul 101", isMe: true });
    expect((await ratingBoard(db, BEN)).map((row) => row.name)).toEqual(["Lince Veloz 102"]);
    await setListed(db, ANA, true);
  });

  it("promotes last week's top player when a new week starts, once", async () => {
    expect(await rollTier(db, ANA, "2026-12-28")).toBe(1);
    expect(await rollTier(db, ANA, "2026-12-28")).toBe(1);
    expect(await rollTier(db, BEN, "2026-12-28")).toBe(0);
  });
});

describe("daily effort, badges and coins", () => {
  const day = (n: number) => new Date(Date.UTC(2027, 1, 1 + n, 12));
  it("caps a day and pays the goal coins once", async () => {
    const before = (await dailySummary(db, DEE, day(0))).coins;
    await addEffort(db, DEE, { reading: 10 }, day(0));
    expect(await dailySummary(db, DEE, day(0))).toMatchObject({ points: 30, streak: 0, coins: before });
    await addEffort(db, DEE, { speaking: 5 }, day(0));
    await addEffort(db, DEE, { cards: 500 }, day(0));
    expect(await dailySummary(db, DEE, day(0))).toMatchObject({ points: 300, streak: 1, coins: before + 5 });
    await recordVoiceCheckIn(db, DEE, day(1));
    await recordVoiceCheckIn(db, DEE, day(1));
    expect(await dailySummary(db, DEE, day(1))).toMatchObject({ points: 12, spokeUp: true, streak: 1 });
  });

  it("gives each badge once, with its coins", async () => {
    await recordVisit(db, BEN, "Europe/Lisbon", day(0));
    const before = (await dailySummary(db, BEN)).coins;
    const fresh = await awardBadges(db, BEN);
    expect(fresh).toEqual(expect.arrayContaining(["first_day", "game_1"]));
    expect(fresh).not.toContain("win_1");
    expect((await dailySummary(db, BEN)).coins).toBe(before + fresh.length * 20);
    expect(await awardBadges(db, BEN)).toEqual([]);
    expect((await badgeProgress(db, BEN)).find((badge) => badge.id === "logins_7")).toMatchObject({ at: 1, earnedAt: null });
    expect(await awardBadges(db, ANA)).toContain("win_1");
  });

  it("splits a pot between those who kept their goal", async () => {
    expect(await makePledge(db, ANA, 7, 25, day(9))).toBe("ok");
    expect(await makePledge(db, ANA, 7, 25, day(9))).toBe("active");
    expect(await makePledge(db, BEN, 7, 50, day(9))).toBe("ok");
    expect(await makePledge(db, CAM, 7, 5000, day(9))).toBe("coins");
    for (let n = 10; n < 17; n++) await addEffort(db, ANA, { reading: 20 }, day(n));
    await addEffort(db, BEN, { reading: 20 }, day(10));
    const before = (await dailySummary(db, ANA)).coins;
    await settlePledges(db, day(17));
    expect(await myPledge(db, ANA)).toMatchObject({ settled: false, daysMet: 7, people: 2, pot: 75 });
    await settlePledges(db, day(19));
    await settlePledges(db, day(19));
    expect(await myPledge(db, ANA)).toMatchObject({ kept: true, payout: 75 });
    expect(await myPledge(db, BEN)).toMatchObject({ kept: false, payout: 0, daysMet: 1 });
    expect((await dailySummary(db, ANA)).coins).toBe(before + 75);
  });
});

describe("study pods", () => {
  const now = new Date("2027-03-10T12:00:00Z");
  it("shares a streak, a weekly board and a story, and stays private", async () => {
    expect(await createPod(db, ANA, false, now)).toBe(true);
    expect(await createPod(db, ANA, false, now)).toBe(false);
    const { code, id: podId } = (await getPod(db, ANA, now))!;
    expect(await joinPod(db, BEN, "WRONGAAA", now)).toBe("no_pod");
    expect(await joinPod(db, BEN, code, now)).toBe("joined");
    await addEffort(db, ANA, { reading: 20 }, now);
    expect((await getPod(db, ANA, now))!.streak).toBe(0);
    await addEffort(db, BEN, { cards: 15 }, now);
    const pod = (await getPod(db, BEN, now))!;
    expect(pod.streak).toBe(1);
    expect(JSON.stringify(pod)).not.toContain(ANA);
    expect(await getPod(db, CAM, now)).toBeNull();
    expect(await effortBoard(db, BEN, "2027-03-08", podId)).toHaveLength(2);

    expect(await addStoryLine(db, ANA, podId, 1, "Era uma vez um galo.")).toBe(true);
    expect(await addStoryLine(db, ANA, podId, 1, "Outra vez eu.")).toBe(false); // not their turn
    expect(await addStoryLine(db, CAM, podId, 1, "Olá.")).toBe(false); // not in the pod
    for (let miss = 0; miss < 3; miss++) expect(await addStoryLine(db, BEN, podId, 1, null)).toBe(true);
    expect(await getStory(db, ANA, podId)).toMatchObject({ lives: 0, over: true, lines: [{ text: "Era uma vez um galo.", isMe: true }] });
    expect(await addStoryLine(db, ANA, podId, 2, "Um novo dia.")).toBe(true);
    await leavePod(db, ANA);
    expect((await getPod(db, BEN, now))!.members).toHaveLength(1);
  });

  it("exports the learner's own game data without answers or other people", async () => {
    const data = await exportLearner(db, BEN);
    expect(data.player).toMatchObject({ name: "Lince Veloz 102" });
    expect(data.games.length).toBeGreaterThan(0);
    expect(JSON.stringify(data)).not.toMatch(/Galo Azul|"seed"|"question"/);
    expect(JSON.stringify(data)).not.toContain(ANA);
  });

  it("removes every trace of a player who leaves, and of a learner who is erased", async () => {
    await leavePlay(db, BEN);
    expect([await getPlayer(db, BEN), await getPod(db, BEN), await myMatches(db, BEN)]).toEqual([null, null, []]);
    expect((await badgeProgress(db, BEN)).some((badge) => badge.earnedAt)).toBe(true);
    await deleteLearner(db, BEN);
    expect(await exportLearner(db, BEN)).toMatchObject({ profile: null, activity: [], badges: [], player: null, games: [], coinGoals: [] });
  });
});
