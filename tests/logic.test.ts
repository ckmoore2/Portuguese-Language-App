import { describe, expect, it } from "vitest";
import { acceptedPhrases, MISSIONS } from "@/lib/content/missions";
import { MISSION_TYPES, REGIONS } from "@/lib/domain";
import { accuracy, buildRounds, isCorrectSelection } from "@/lib/game/engine";
import { ACTIVITY_KINDS } from "@/lib/game/types";
import { checkTyped, compareWords, findBrazilianForms, firstLetters, transcriptContains } from "@/lib/language/ptpt";
import { UNITS } from "@/lib/content/curriculum";
import { buildPath, MOVE_ON_AFTER, secondMission, type PathInput } from "@/lib/session/path";
import { buildRotation, phaseFor, type Phase } from "@/lib/session/rotation";
import { NEW_CARD, schedule } from "@/lib/session/srs";

describe("pt-PT check", () => {
  it.each([
    ["Vou pegar o ônibus", "autocarro"],
    ["O meu celular", "telemóvel"],
    ["Estou aprendendo português", "estar a + infinitive"],
    ["Me chamo Maya", "verb first, then the pronoun (Chamo-me…)"],
  ])("flags %s", (text, suggestion) => {
    expect(findBrazilianForms(text).map((f) => f.suggestion)).toContain(suggestion);
  });
  it.each(["Chamo-me Maya.", "Estou a aprender.", "Não me lembro.", "Está lindo hoje.", "Se quiser, espere.", "extremamente", "Estou quando posso"])(
    "accepts %s",
    (text) => expect(findBrazilianForms(text)).toEqual([]),
  );
});

describe("speech matching", () => {
  it("ignores accents, case and hyphens, and tolerates small recognition slips", () => {
    expect(transcriptContains("Eu queria uma TOSTA MISTA e um galao por favor", "tosta-mista")).toBe(true);
    expect(transcriptContains("queria um galão", "galão")).toBe(true);
    expect(transcriptContains("queria uma torada", "torrada")).toBe(true);
  });
  it("does not accept a different item", () => {
    expect(transcriptContains("queria um chá", "café")).toBe(false);
    expect(transcriptContains("uma meia de água", "meia de leite")).toBe(false);
    expect(transcriptContains("um bilhete para o centro", "bilhete para o aeroporto")).toBe(false);
  });
  it("scores a partial reading", () => {
    expect(compareWords("um pastel de nata", "um pastel")).toMatchObject({ score: 50 });
    expect(compareWords("um café", "").score).toBe(0);
  });
});

describe("typed recall", () => {
  it.each([
    ["um galao", "um galão", "right"],
    ["Uma tosta mista", "uma tosta-mista", "right"],
    ["um torrada", "uma torrada", "article"],
    ["torrada", "uma torrada", "article"],
    ["dores nas costsa", "dores nas costas", "wrong"],
    ["dores nas costaz", "dores nas costas", "right"],
    ["leite", "um pacote de leite", "wrong"],
    ["um chá", "um café", "wrong"],
    ["", "ler", "wrong"],
    ["um", "uma torrada", "wrong"],
  ])("%s for %s is %s", (answer, phrase, expected) => expect(checkTyped(answer, phrase)).toBe(expected));
  it("accepts another region's word for the same thing, and nothing else", () => {
    const items = Object.values(MISSIONS).flatMap((m) => m.items);
    const shared = items.filter((item) => acceptedPhrases(item).length > 1).map((item) => item.phrase);
    expect(shared.sort()).toEqual(["um fino", "uma imperial"]);
  });
  it("hints with first letters", () => expect(firstLetters("o nariz entupido")).toBe("o n… e…"));
  it("accepts every phrase the app teaches, typed exactly", () => {
    for (const item of Object.values(MISSIONS).flatMap((m) => m.items)) expect(checkTyped(item.phrase, item.phrase), item.phrase).toBe("right");
  });
});

describe("game engine", () => {
  const cases = MISSION_TYPES.flatMap((type) => REGIONS.flatMap((region) => [1, 5].map((scaffolding) => ({ type, region, scaffolding }))));
  it.each(cases)("$type in $region at support $scaffolding is always winnable", ({ type, region, scaffolding }) => {
    for (let seed = 0; seed < 40; seed++) {
      const rounds = buildRounds(MISSIONS[type], { region, scaffolding, seed });
      expect(new Set(rounds.map((r) => r.kind))).toEqual(new Set(ACTIVITY_KINDS));
      expect(new Set(rounds.map((r) => r.id)).size).toBe(rounds.length);
      for (const round of rounds) {
        expect(new Set(round.targetIds).size).toBe(round.targetIds.length);
        expect(new Set(round.optionIds).size).toBe(round.optionIds.length);
        for (const id of round.targetIds) expect(round.optionIds).toContain(id);
        expect(round.optionIds.length).toBeGreaterThan(round.targetIds.length);
        expect(isCorrectSelection(round, round.targetIds)).toBe(true);
        expect(round.spoken.length).toBeLessThanOrEqual(400);
      }
    }
  });
  it("asks weak items first and repeats exactly for the same seed", () => {
    const options = { region: "porto", scaffolding: 4, seed: 9, weakItemIds: ["francesinha"] } as const;
    const rounds = buildRounds(MISSIONS.cascading_cafe, options);
    expect(rounds[0].targetIds).toEqual(["francesinha"]);
    expect(buildRounds(MISSIONS.cascading_cafe, options)).toEqual(rounds);
  });
  it("rejects missing and extra selections", () => {
    expect(isCorrectSelection({ targetIds: ["a", "b"] }, ["a"])).toBe(false);
    expect(isCorrectSelection({ targetIds: ["a"] }, ["a", "b"])).toBe(false);
  });
  it("leaves self-rated rounds out of accuracy", () => {
    expect(accuracy([1, null, 0.5])).toBe(0.75);
    expect(accuracy([null])).toBeNull();
  });
});

describe("rotation", () => {
  it("puts a break between rounds and never runs two games or lessons back to back", () => {
    for (const phase of [1, 2, 3, 4] as Phase[]) {
      for (const tutorAvailable of [true, false]) {
        const kinds = buildRotation({
          phase, step: 5, lessons: ["where_is", "what_time"], text: { kind: "writing", id: "w_meeting_point" },
          missions: ["transit_ticket", "market_day"], dueReviews: 3, tutorAvailable,
        }).map((b) => b.kind);
        expect(kinds[0]).toBe("review");
        expect(kinds).toContain("game");
        expect(kinds).toContain("fact");
        expect(kinds.slice(1, -1)).toContain("break");
        expect(kinds.indexOf("check")).toBeGreaterThan(kinds.lastIndexOf("game"));
        kinds.forEach((kind, i) => i && expect(kind).not.toBe(kinds[i - 1]));
        if (!tutorAvailable) expect(kinds).not.toContain("tutor");
      }
    }
  });
  it("moves through phases as units are finished, and lets experienced learners start further on", () => {
    expect([0, 1, 4, 9].map((n) => phaseFor(n, "A0"))).toEqual([1, 2, 3, 4]);
    expect(phaseFor(0, "B1")).toBe(3);
  });
});

describe("path through the units", () => {
  const input = (change: Partial<PathInput> = {}): PathInput => ({ cefr: "A0", study: [], plays: [], metMissions: [], ...change });
  const lesson = (itemId: string, best: number, tries = 1) => ({ kind: "lesson" as const, itemId, best, tries });
  const [first, second] = UNITS;

  it("starts beginners at the first unit and A2 learners at the first A2 unit", () => {
    expect(buildPath(input())).toMatchObject({ current: { id: first.id }, lessons: [first.lessons[0], first.lessons[1]], unitsDone: 0 });
    const later = buildPath(input({ cefr: "A2" }));
    expect(later.current.level).toBe("A2");
    expect(later.units[0].status).toBe("assumed");
  });
  it("needs the standard in every lesson and the mission, however often they were played", () => {
    const plays = [{ missionType: first.mission, plays: 2 }];
    expect(buildPath(input({ plays, study: first.lessons.map((id) => lesson(id, 0.75, 2)) })).current.id).toBe(first.id);
    expect(buildPath(input({ plays, study: first.lessons.map((id) => lesson(id, 0.875)) })).current.id).toBe(first.id);
    const done = buildPath(input({ plays, study: first.lessons.map((id) => lesson(id, 0.875)), metMissions: [first.mission] }));
    expect(done).toMatchObject({ current: { id: second.id }, unitsDone: 1 });
  });
  it("skips a lesson that was met and teaches the next one", () => {
    expect(buildPath(input({ study: [lesson(first.lessons[0], 1)] })).lessons).toEqual([first.lessons[1], second.lessons[0]]);
  });
  it("goes on after enough tries, marks the unit for another visit, and doesn't count it as done", () => {
    const stuck = input({ study: first.lessons.map((id) => lesson(id, 0.5, MOVE_ON_AFTER)), plays: [{ missionType: first.mission, plays: MOVE_ON_AFTER }] });
    const path = buildPath(stuck);
    expect(path).toMatchObject({ current: { id: second.id }, unitsDone: 0, revisit: [first.mission] });
    expect(path.units[0].status).toBe("revisit");
    expect(secondMission(path, [], stuck.plays, 3)).toBe(first.mission);
  });
  it("keeps a finished unit finished when a lesson is added to it, and brings that lesson into the session", () => {
    const unit = UNITS.find((entry) => entry.addedLater)!;
    const [added] = unit.addedLater!;
    const before = UNITS.slice(0, UNITS.indexOf(unit) + 1);
    const study = before.flatMap((entry) => entry.lessons).filter((id) => id !== added).map((id) => lesson(id, 1));
    const metMissions = before.map((entry) => entry.mission);
    const next = UNITS[before.length];
    expect(buildPath(input({ study, metMissions }))).toMatchObject({ unitsDone: before.length, current: { id: next.id }, lessons: [next.lessons[0], added] });
    const caughtUp = buildPath(input({ study: [...study, lesson(added, 1)], metMissions }));
    expect(caughtUp.lessons).not.toContain(added);
    for (const entry of UNITS) for (const id of entry.addedLater ?? []) expect(entry.lessons).toContain(id);
  });
  describe("a unit added after people had started", () => {
    const added = UNITS.find((unit) => unit.optionalOncePast)!;
    const next = UNITS[UNITS.indexOf(added) + 1];
    const after = UNITS[UNITS.indexOf(added) + 2];
    const finish = (units: readonly (typeof UNITS)[number][]) => ({
      study: units.flatMap((unit) => unit.lessons.map((id) => lesson(id, 1))),
      metMissions: units.map((unit) => unit.mission),
      plays: units.map((unit) => ({ missionType: unit.mission, plays: 1 })),
    });
    const statusOf = (path: ReturnType<typeof buildPath>) => path.units.find((entry) => entry.unit === added)!.status;

    it("is optional once a later unit is finished, and stays out of the session", () => {
      const change = finish([next]);
      const path = buildPath(input(change));
      expect(path).toMatchObject({ current: { id: after.id }, unitsDone: 1, revisit: [] });
      expect(statusOf(path)).toBe("optional");
      for (const id of path.lessons) expect(added.lessons).not.toContain(id);
      for (let step = 0; step < 6; step++) expect(secondMission(path, [], change.plays, step)).not.toBe(added.mission);
    });
    it("is optional too when the later unit was tried enough to move on", () => {
      const study = next.lessons.map((id) => lesson(id, 0.5, MOVE_ON_AFTER));
      const path = buildPath(input({ study, plays: [{ missionType: next.mission, plays: MOVE_ON_AFTER }] }));
      expect(statusOf(path)).toBe("optional");
      expect(path.current.id).toBe(after.id);
    });
    it("still comes first for someone who hasn't finished a later unit", () => {
      const [firstLesson] = next.lessons;
      const path = buildPath(input({ study: [lesson(firstLesson, 1)], metMissions: [next.mission] }));
      expect(path.current.id).toBe(added.id);
      expect(statusOf(path)).toBe("current");
    });
    it("doesn't pull anyone back when they try part of it, and counts when they finish it", () => {
      const { study, metMissions } = finish([next]);
      const tried = buildPath(input({ study: [...study, lesson(added.lessons[0], 0.5)], metMissions }));
      expect(statusOf(tried)).toBe("optional");
      expect(tried.current.id).toBe(after.id);
      const both = buildPath(input(finish([added, next])));
      expect(statusOf(both)).toBe("done");
      expect(both.unitsDone).toBe(2);
    });
    it("isn't brought in when every other unit is finished", () => {
      const path = buildPath(input(finish(UNITS.filter((unit) => unit !== added))));
      expect(statusOf(path)).toBe("optional");
      expect(path.current).toBe(UNITS.at(-1));
      expect(new Set(path.lessons).size).toBe(2);
      for (const id of path.lessons) expect(added.lessons).not.toContain(id);
    });
    it("keeps the usual label for A2 learners, and other unfinished units still hold the path", () => {
      expect(statusOf(buildPath(input({ cefr: "A2", ...finish([UNITS.at(-1)!]) })))).toBe("assumed");
      expect(buildPath(input(finish([UNITS.at(-1)!]))).current.id).toBe(next.id);
    });
  });
  it("goes back to the lesson that failed, not the one that was met", () => {
    const [met, failed] = first.lessons;
    const study = UNITS.flatMap((unit) => unit.lessons.map((id) => (id === failed ? lesson(id, 0.5, MOVE_ON_AFTER) : lesson(id, 1))));
    const path = buildPath(input({ study, metMissions: UNITS.map((unit) => unit.mission) }));
    expect(path.current.id).toBe(first.id);
    expect(path.lessons[0]).toBe(failed);
    expect(path.lessons[1]).not.toBe(failed);
    expect(met).toBeDefined();
  });
  it("uses both missions in every phase, with and without the tutor", () => {
    for (const phase of [1, 2, 3, 4] as Phase[]) for (const tutorAvailable of [true, false]) {
      const missions = [0, 1].flatMap((step) => buildRotation({ phase, step, lessons: ["where_is", "what_time"], text: { kind: "story", id: first.story }, missions: ["transit_ticket", "market_day"], dueReviews: 0, tutorAvailable })
        .flatMap((block) => ("mission" in block ? [block.mission] : [])));
      expect(new Set(missions), `phase ${phase}`).toEqual(new Set(["transit_ticket", "market_day"]));
    }
  });
  it("still has something to do when every unit is finished", () => {
    const all = input({ study: UNITS.flatMap((unit) => unit.lessons.map((id) => lesson(id, 1))), metMissions: UNITS.map((unit) => unit.mission) });
    const path = buildPath(all);
    expect(path.unitsDone).toBe(UNITS.length);
    expect(new Set(path.lessons).size).toBe(2);
    expect(MISSION_TYPES).toContain(secondMission(path, [], [], 0));
  });
  it("alternates the unit's story with its writing task", () => {
    const read = { kind: "story" as const, itemId: first.story, best: 1, tries: 1 };
    expect(buildPath(input()).text.kind).toBe("story");
    expect(buildPath(input({ study: [read] })).text).toEqual({ kind: "writing", id: first.writing });
    expect(buildPath(input({ study: [read, { kind: "writing", itemId: first.writing, best: null, tries: 1 }] })).text.kind).toBe("story");
  });
  it("puts the learner's goals in the second game, never the same mission twice", () => {
    const path = buildPath(input());
    expect(secondMission(path, ["apartment_viewing"], [], 1)).toBe("apartment_viewing");
    expect(secondMission(path, [first.mission], [], 1)).not.toBe(first.mission);
  });
});

describe("spaced recall", () => {
  it("widens after hits and resets to tomorrow after a miss", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const first = schedule(NEW_CARD, true, now);
    const second = schedule(first, true, first.dueAt);
    const third = schedule(second, true, second.dueAt);
    expect([first, second, third].map((c) => c.intervalDays)).toEqual([1, 3, 7]);
    const missed = schedule(third, false, now);
    expect(missed.intervalDays).toBe(1);
    expect(missed.ease).toBeLessThan(third.ease);
    expect(missed.dueAt.toISOString()).toBe("2026-01-02T00:00:00.000Z");
  });
  it("doesn't count a repeat in the same sitting, or a pick from a list, as remembering", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const first = schedule(NEW_CARD, true, now);
    expect(schedule(first, true, now)).toEqual(first);
    expect(schedule(first, "recognized", first.dueAt)).toEqual(first);
    expect(schedule(NEW_CARD, "recognized", now).intervalDays).toBe(1);
    expect(schedule(first, false, now).intervalDays).toBe(1);
  });
});
