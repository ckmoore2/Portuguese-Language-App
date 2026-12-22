import { describe, expect, it } from "vitest";
import { ACTIVITY_KINDS, type ActivityKind } from "@/lib/game/types";
import {
  barFor, CIPLE, EVIDENCE, exitCheckIds, FAMILIAR, judgeMission, judgeProgress, judgeSession, nextSteps, SKILL_OF, STANDARD, STRONG, type Play,
} from "@/lib/standards";

const round = (kind: ActivityKind, score: number | null) => ({ kind, score });
const mission = (speech: number | null, listening: number | null, visual: number | null) => [
  round("say_item", speech), round("say_item", speech), round("say_order", speech),
  round("hear_select", listening), round("hear_select", listening), round("hear_order", listening),
  round("read_select", visual), round("read_select", visual), round("read_order", visual),
];
const plays = (days: number, rounds: Play["rounds"], from = 1): Play[] =>
  Array.from({ length: days }, (_, i) => ({ completedAt: new Date(Date.UTC(2026, 0, from + i, 12)), rounds }));

describe("standards", () => {
  it("ties the bars to the A2 exam", () => {
    expect(barFor(CIPLE.pass)).toBeCloseTo(0.719, 3);
    expect(barFor(CIPLE.good)).toBeCloseTo(0.8125, 4);
    expect(barFor(CIPLE.veryGood)).toBeCloseTo(0.906, 3);
    expect(FAMILIAR).toBeGreaterThanOrEqual(barFor(CIPLE.pass));
    expect(STANDARD).toBeGreaterThan(FAMILIAR);
    expect(STRONG).toBeGreaterThan(STANDARD);
    expect(Object.values(CIPLE.weights).reduce<number>((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it("gives every activity a skill", () => {
    expect(new Set(ACTIVITY_KINDS.map((kind) => SKILL_OF[kind]))).toEqual(new Set(["speech", "listening", "visual"]));
  });
});

describe("mission standard", () => {
  it("allows one second try per skill, not two", () => {
    const oneSlip = [...mission(1, 1, 1).slice(1), round("say_item", 0.5)];
    expect(judgeMission(oneSlip).verdict).toBe("met");
    const twoSlips = [...mission(1, 1, 1).slice(2), round("say_item", 0.5), round("say_item", 0.5)];
    expect(judgeMission(twoSlips).verdict).toBe("not_yet");
  });
  it("doesn't let a strong skill hide a weak one", () => expect(judgeMission(mission(1, 0, 1)).verdict).toBe("not_yet"));
  it("says when a skill wasn't measured", () => {
    expect(judgeMission(mission(null, 1, 1)).verdict).toBe("partial");
    expect(judgeMission(mission(null, 0.5, 1)).verdict).toBe("not_yet");
    expect(judgeMission(mission(null, null, null)).verdict).toBe("unmeasured");
  });
});

describe("session standard", () => {
  const rounds = mission(1, 1, 1);
  const four = [true, true, true, true, false];
  it("needs recall as well as good games", () => {
    expect(judgeSession({ rounds, earlier: four, today: four }).verdict).toBe("met");
    expect(judgeSession({ rounds, earlier: [true, false], today: four }).verdict).toBe("not_yet");
    expect(judgeSession({ rounds, earlier: [], today: [true, false] }).verdict).toBe("not_yet");
  });
  it("doesn't hold an empty review pile against a new learner", () => {
    expect(judgeSession({ rounds, earlier: [], today: four }).verdict).toBe("met");
  });
});

describe("progress", () => {
  const words = { kept: 9, total: 10 };
  it("waits for enough rounds on enough days", () => {
    const oneDay = Array.from({ length: 5 }, () => plays(1, mission(1, 1, 1))[0]);
    expect(judgeProgress(oneDay, words).skills.listening).toMatchObject({ level: "gathering", days: 1 });
    expect(judgeProgress(plays(4, mission(1, 1, 1)), words).skills.listening).toMatchObject({ level: "strong", graded: EVIDENCE.rounds });
  });
  it("forgets an old bad week", () => {
    const history = [...plays(8, mission(0, 0, 0)), ...plays(8, mission(1, 1, 1), 20)];
    expect(judgeProgress(history, words).ready).toBe(true);
  });
  it("is never ready without speech, or before words have stuck", () => {
    expect(judgeProgress(plays(8, mission(null, 1, 1)), words)).toMatchObject({ ready: false, skills: { speech: { level: "unmeasured" } } });
    expect(judgeProgress(plays(8, mission(1, 1, 1)), { kept: 7, total: 10 }).ready).toBe(false);
    expect(judgeProgress([], { kept: 0, total: 0 }).ready).toBe(false);
  });
  it("puts the weakest skill first in the advice", () => {
    const steps = nextSteps(judgeProgress(plays(8, mission(0.5, 0, 1)), words));
    expect(steps[0]).toMatch(/^Listening:/);
    expect(steps[1]).toMatch(/^Speaking:/);
    expect(nextSteps(judgeProgress([], { kept: 0, total: 10 }))).toHaveLength(4);
  });
});

it("asks missed words first in the exit check, without repeats", () => {
  const rounds = [
    { itemIds: ["a"], score: 1 }, { itemIds: ["b", "c"], score: 0.5 }, { itemIds: ["a", "d"], score: null }, { itemIds: ["e", "f"], score: 1 },
  ];
  expect(exitCheckIds(rounds)).toEqual(["b", "c", "a", "d", "e"]);
});
