import { sql } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { allow } from "@/lib/api/guard";
import { assertPortugalVoice, buildSsml, parseAssessment } from "@/lib/audio/azure";
import { NoSpeechError } from "@/lib/audio/types";
import { encodeWav, isSupportedWav, MAX_WAV_BYTES } from "@/lib/audio/wav";
import { connectLocal, type Db } from "@/lib/db/client";
import {
  addContext, addEvents, bringBack, deleteContext, deleteLearner, dueCards, exportLearner, getLearner, gradeCards, listContext, keptItemIds, metMissions, missionStats, nearestContext,
  recentFriction, recentPlays, saveMission, saveOnboarding, saveStudy, studyRecords, updatePedagogy, updateProfile,
} from "@/lib/db/repo";
import { EMBEDDING_DIMENSIONS } from "@/lib/db/schema";
import type { Recall } from "@/lib/session/srs";
import { KEPT_INTERVAL_DAYS } from "@/lib/standards";
import { buildBriefing } from "@/lib/memory/retriever";
import { tutorPrompt } from "@/lib/ai/prompts/tutor";

const ANA = "00000000-0000-4000-8000-00000000000a";
const BEN = "00000000-0000-4000-8000-00000000000b";
const setup = { region: "porto", cefr: "A0", timeline: "exploring", style: "examples", goalFacts: ["Wants to rent an apartment."] } as const;
const vector = (hot: number) => Array.from({ length: EMBEDDING_DIMENSIONS }, (_, i) => (i === hot ? 1 : 0));

describe("database (real Postgres with pgvector)", () => {
  let db: Db;
  beforeAll(async () => {
    db = await connectLocal();
    await saveOnboarding(db, ANA, { ...setup, goalFacts: [...setup.goalFacts], interest: "Likes Bonfim" });
    await saveOnboarding(db, BEN, { ...setup, region: "algarve", goalFacts: [] });
  });

  it("saves onboarding and replaces goals without losing other notes", async () => {
    expect(await getLearner(db, ANA)).toMatchObject({ selectedRegion: "porto", targetDialect: "pt-PT", pedagogy: { scaffoldingLevel: 5 } });
    await saveOnboarding(db, ANA, { ...setup, region: "lisbon", goalFacts: ["Wants to use trains."] });
    const facts = (await listContext(db, ANA)).map((f) => f.factText);
    expect(facts).toEqual(expect.arrayContaining(["Wants to use trains.", "Likes Bonfim"]));
    expect(facts).not.toContain("Wants to rent an apartment.");
  });

  it("brings back a missed game word only when this learner already has it in review", async () => {
    const DEE = "00000000-0000-4000-8000-00000000000d";
    const later = new Date(Date.now() + 5 * 86_400_000);
    const EVE = "00000000-0000-4000-8000-00000000000e";
    for (const id of [DEE, EVE]) {
      await saveOnboarding(db, id, { ...setup, goalFacts: [] });
      await gradeCards(db, id, new Map<string, Recall>([["pt_known", true]]));
    }
    await bringBack(db, DEE, ["pt_known", "pt_never_seen"]);
    await bringBack(db, DEE, []);
    expect(await dueCards(db, DEE, 50, later)).toEqual(["pt_known"]);
    const cards = (await exportLearner(db, DEE)).reviews;
    const others = (await exportLearner(db, EVE)).reviews;
    expect(cards.find((card) => card.itemId === "pt_known")!.ease).toBeLessThan(others.find((card) => card.itemId === "pt_known")!.ease);
  });

  it("keeps the learned help level and one copy of a note when the plan is saved again", async () => {
    const CAM = "00000000-0000-4000-8000-00000000000c";
    const plan = { ...setup, goalFacts: [], interest: "Bringing two kids" };
    await saveOnboarding(db, CAM, plan);
    await updatePedagogy(db, CAM, { scaffoldingDelta: -2 });
    await saveOnboarding(db, CAM, { ...plan, region: "coimbra" });
    expect((await getLearner(db, CAM))?.pedagogy.scaffoldingLevel).toBe(3);
    expect(await listContext(db, CAM)).toHaveLength(1);
    await saveOnboarding(db, CAM, { ...plan, cefr: "B2" });
    expect((await getLearner(db, CAM))?.pedagogy.scaffoldingLevel).toBe(2);
  });

  it("finds the closest memory, only for the same learner and embedding model", async () => {
    const fact = (factText: string, hot: number, embeddingModel = "m1") => ({ category: "lifestyle" as const, factText, embedding: vector(hot), embeddingModel });
    await addContext(db, ANA, [fact("Runs marathons", 1), fact("Loves jazz", 2), fact("Old model row", 2, "m0")]);
    await addContext(db, BEN, [fact("Ben's secret", 2)]);
    const found = (await nearestContext(db, ANA, vector(2), "m1", 5)).map((r) => r.factText);
    expect(found).toEqual(["Loves jazz", "Runs marathons"]);
  });

  it("exports one learner's data and nobody else's, without the search index", async () => {
    await updateProfile(db, ANA, { displayName: "Ana", saveTutorNotes: false });
    const data = await exportLearner(db, ANA);
    expect(data.profile).toMatchObject({ id: ANA, displayName: "Ana", saveTutorNotes: false });
    expect(data.notes.map((note) => note.text)).toContain("Likes Bonfim");
    expect(JSON.stringify(data)).not.toMatch(/Ben's secret|embedding/);
    expect(await getLearner(db, BEN)).toMatchObject({ displayName: null, saveTutorNotes: true });
  });

  it("does not store the same fact twice", async () => {
    const jazz = { category: "lifestyle" as const, factText: "loves JAZZ", embedding: null, embeddingModel: null };
    expect(await addContext(db, ANA, [jazz])).toBe(0);
  });

  it("won't let one learner delete another's notes", async () => {
    const [note] = await listContext(db, BEN);
    await deleteContext(db, ANA, note.id);
    expect((await listContext(db, BEN)).some((n) => n.id === note.id)).toBe(true);
  });

  it("ranks friction, ignores breakthroughs, and keeps support between 1 and 5", async () => {
    await addEvents(db, ANA, [
      { eventType: "recognition_miss", conceptTag: "galao" }, { eventType: "audio_replay", conceptTag: "galao" },
      { eventType: "lookup", conceptTag: "esquina" }, { eventType: "breakthrough", conceptTag: "clitics" },
    ]);
    expect(await recentFriction(db, ANA)).toEqual([{ tag: "galao", count: 2 }, { tag: "esquina", count: 1 }]);
    await updatePedagogy(db, ANA, { scaffoldingDelta: 1 });
    expect((await getLearner(db, ANA))?.pedagogy).toMatchObject({ scaffoldingLevel: 5, activeWeaknesses: [{ tag: "galao", count: 2 }, { tag: "esquina", count: 1 }] });
    for (let i = 0; i < 6; i++) await updatePedagogy(db, ANA, { scaffoldingDelta: -1 });
    expect((await getLearner(db, ANA))?.pedagogy.scaffoldingLevel).toBe(1);
  });

  it("schedules reviews and reschedules on conflict", async () => {
    const monday = new Date("2026-01-05T12:00:00Z");
    const days = (n: number) => new Date(monday.getTime() + n * 86_400_000);
    await gradeCards(db, ANA, new Map([["galao", true], ["cha", false]]), monday);
    expect(await dueCards(db, ANA, 8, monday)).toEqual([]);
    expect((await dueCards(db, ANA, 8, days(1))).sort()).toEqual(["cha", "galao"]);
    await gradeCards(db, ANA, new Map([["galao", true]]), days(1));
    expect(await dueCards(db, ANA, 8, days(2))).toEqual(["cha"]);
    expect(await dueCards(db, BEN, 8, days(30))).toEqual([]);
  });

  it("finds words that stuck and recent plays, for one learner only", async () => {
    let now = new Date("2026-02-01T12:00:00Z");
    for (let hit = 0; hit < 4; hit++) {
      expect(await keptItemIds(db, BEN, KEPT_INTERVAL_DAYS)).toEqual([]);
      await gradeCards(db, BEN, new Map<string, Recall>([["torrada", true], ["cha", "recognized"]]), now);
      now = new Date(now.getTime() + 20 * 86_400_000);
    }
    expect(await keptItemIds(db, BEN, KEPT_INTERVAL_DAYS)).toEqual(["torrada"]);
    expect(await keptItemIds(db, ANA, KEPT_INTERVAL_DAYS)).toEqual([]);

    const rounds = [{ kind: "read_select" as const, itemIds: ["cha"], score: 1 }];
    await saveMission(db, BEN, { missionType: "cascading_cafe", region: "algarve", rounds, accuracy: 1 });
    expect(await recentPlays(db, BEN)).toEqual([{ completedAt: expect.any(Date), rounds }]);
    expect(await recentPlays(db, ANA)).toEqual([]);
  });

  it("builds a briefing that stays with its learner", async () => {
    const briefing = await buildBriefing(db, (await getLearner(db, ANA))!, "");
    expect(briefing.facts[0]).toBe("Wants to use trains.");
    const prompt = tutorPrompt(briefing, "roleplay", "transit_ticket");
    expect(prompt).toContain("Cais do Sodré");
    expect(prompt).not.toContain("Ben's secret");
  });

  it("keeps the best study score per learner, counts tries, and exports them", async () => {
    await saveStudy(db, ANA, { kind: "lesson", itemId: "where_is", score: 0.875 });
    await saveStudy(db, ANA, { kind: "lesson", itemId: "where_is", score: 0.5 });
    await saveStudy(db, ANA, { kind: "writing", itemId: "w_my_day", score: null });
    await saveStudy(db, ANA, { kind: "writing", itemId: "w_my_day", score: null });
    const rows = await studyRecords(db, ANA);
    expect(rows).toHaveLength(2);
    expect(rows).toEqual(expect.arrayContaining([
      { kind: "lesson", itemId: "where_is", best: 0.875, tries: 2, updatedAt: expect.any(Date) }, { kind: "writing", itemId: "w_my_day", best: null, tries: 2, updatedAt: expect.any(Date) },
    ]));
    expect(await studyRecords(db, BEN)).toEqual([]);
    expect((await exportLearner(db, ANA)).study).toHaveLength(2);
  });

  it("counts a mission as met only when every measured skill reached the bar", async () => {
    const DEE = "00000000-0000-4000-8000-00000000000d";
    await saveOnboarding(db, DEE, { ...setup, goalFacts: [] });
    const rounds = (visual: number, listening: number | null) => [
      ...Array.from({ length: 5 }, () => ({ kind: "read_select" as const, itemIds: ["cafe"], score: visual })),
      { kind: "hear_select" as const, itemIds: ["cafe"], score: listening }, { kind: "say_item" as const, itemIds: ["cafe"], score: null },
    ];
    await saveMission(db, DEE, { missionType: "market_day", region: "porto", rounds: rounds(1, 0.5), accuracy: 0.92 });
    await saveMission(db, DEE, { missionType: "cascading_cafe", region: "porto", rounds: rounds(1, 1), accuracy: 1 });
    expect(await metMissions(db, DEE)).toEqual(["cascading_cafe"]);
    await saveMission(db, DEE, { missionType: "clothes_shop", region: "porto", rounds: rounds(1, null), accuracy: 1 }); // words shown
    expect(await metMissions(db, DEE)).toEqual(["cascading_cafe"]);
    await saveMission(db, DEE, { missionType: "work_day", region: "porto", rounds: rounds(1, 1), accuracy: 1 });
    expect(await metMissions(db, BEN)).not.toContain("work_day");
  });

  it("tells the tutor which unit and patterns to practice, with names it can read", async () => {
    await addEvents(db, ANA, Array.from({ length: 9 }, () => ({ eventType: "grammar_error" as const, conceptTag: "need_to" })));
    const briefing = await buildBriefing(db, (await getLearner(db, ANA))!, "");
    expect(briefing.unit).toMatchObject({
      title: "Spot the patterns",
      patterns: ["o → [u], e → [ɨ], final s → [ʃ], -ção → [sɐ̃w̃]", "-ção, -dade, -mente, -vel, -oso, -ista, -ismo"],
      known: ["Onde fica …?"],
    });
    const prompt = tutorPrompt(briefing, "journal", "cascading_cafe");
    expect(prompt).toContain("Now studying: Spot the patterns");
    expect(prompt).not.toContain("need_to");
    expect(prompt).toContain("Let the learner try first");
  });

  it("counts the units below a learner's starting level as known", async () => {
    const EVE = "00000000-0000-4000-8000-00000000000e";
    await saveOnboarding(db, EVE, { ...setup, goalFacts: [], cefr: "B2" });
    const briefing = await buildBriefing(db, (await getLearner(db, EVE))!, "");
    expect(briefing.unit.known).toContain("Queria …, se faz favor.");
    expect(tutorPrompt(briefing, "open", "cascading_cafe")).toContain("Pitch your own Portuguese at their level");
  });

  it("turns on row level security for every table", async () => {
    const rows = await db.execute<{ relname: string; relrowsecurity: boolean }>(
      sql`select relname, relrowsecurity from pg_class where relkind = 'r' and relnamespace = 'public'::regnamespace`,
    );
    const list = (Array.isArray(rows) ? rows : (rows as unknown as { rows: typeof rows }).rows) as Array<{ relname: string; relrowsecurity: boolean }>;
    expect(list).toHaveLength(17);
    expect(list.filter((t) => !t.relrowsecurity)).toEqual([]);
  });

  it("erases everything for one learner only", async () => {
    await saveMission(db, ANA, { missionType: "cascading_cafe", region: "lisbon", rounds: [], accuracy: null });
    expect(await missionStats(db, ANA)).toEqual([{ missionType: "cascading_cafe", plays: 1, best: null }]);
    await deleteLearner(db, ANA);
    expect(await getLearner(db, ANA)).toBeNull();
    expect(await listContext(db, ANA)).toEqual([]);
    expect(await missionStats(db, ANA)).toEqual([]);
    expect(await getLearner(db, BEN)).not.toBeNull();
  });
});

describe("speech", () => {
  it("refuses voices that aren't from Portugal", () => {
    expect(() => assertPortugalVoice("pt-BR-FranciscaNeural")).toThrow(/not European Portuguese/);
    expect(assertPortugalVoice("pt-PT-DuarteNeural")).toBe("pt-PT-DuarteNeural");
  });
  it("escapes text so it can't change the SSML", () => {
    const ssml = buildSsml('</voice><voice name="pt-BR-X">', "pt-PT-RaquelNeural", "slow");
    expect(ssml.match(/<voice /g)).toHaveLength(1);
    expect(ssml).toContain('xml:lang="pt-PT"');
  });
  it("reads both shapes of Azure's score", () => {
    const flat = { RecognitionStatus: "Success", NBest: [{ Display: "Um galão.", PronScore: 81.6, Words: [{ Word: "um", AccuracyScore: 95, ErrorType: "None" }, { Word: "galão", AccuracyScore: 40, ErrorType: "Mispronunciation" }] }] };
    const nested = { RecognitionStatus: "Success", NBest: [{ Display: "Um galão.", PronunciationAssessment: { PronScore: 81.6 }, Words: [{ Word: "um", PronunciationAssessment: { AccuracyScore: 95, ErrorType: "None" } }, { Word: "galão", PronunciationAssessment: { AccuracyScore: 40, ErrorType: "Mispronunciation" } }] }] };
    const expected = { basis: "pronunciation", score: 82, transcript: "Um galão.", words: [{ word: "um", ok: true }, { word: "galão", ok: false }] };
    expect(parseAssessment(flat)).toEqual(expected);
    expect(parseAssessment(nested)).toEqual(expected);
    expect(() => parseAssessment({ RecognitionStatus: "NoMatch" })).toThrow(NoSpeechError);
  });
  it("accepts its own WAV output and nothing else", () => {
    expect(isSupportedWav(encodeWav(new Float32Array(1600)))).toBe(true);
    expect(isSupportedWav(new ArrayBuffer(500))).toBe(false);
    expect(isSupportedWav(encodeWav(new Float32Array(MAX_WAV_BYTES)))).toBe(false);
  });
});

it("limits requests per key and recovers after a minute", () => {
  expect([1, 2, 3].map(() => allow("t:a", 2, 1000))).toEqual([true, true, false]);
  expect(allow("t:b", 2, 1000)).toBe(true);
  expect(allow("t:a", 2, 62_000)).toBe(true);
});
