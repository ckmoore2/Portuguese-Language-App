import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { writingPrompt } from "@/lib/ai/prompts/writing";
import type { Exercise } from "@/lib/content/lessons";
import { findWriting } from "@/lib/content/writing";
import { writingClues, writingCorrection } from "@/lib/study/feedback";
import { matchesSentence } from "@/lib/study/practice";
import { checkWriting } from "@/lib/study/writing";

const model = (reply: object) => new MockLanguageModelV4({
  doGenerate: async () => ({
    content: [{ type: "text" as const, text: JSON.stringify(reply) }], finishReason: { unified: "stop" as const, raw: undefined },
    usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } }, warnings: [],
  }),
});
const task = findWriting("w_cafe_order")!;

describe("lesson practice", () => {
  const exercise: Extract<Exercise, { kind: "type" }> = { kind: "type", en: "", pt: "Trabalho aqui, se faz favor.", rule: "", accept: ["Moro cá."] };
  it.each([
    ["trabalho aqui se faz favor", true],
    ["Eu trabalho aqui, por favor.", true],
    ["moro ca", true],
    ["Se faz favor, trabalho aqui.", true],
    ["Trabalha aqui, se faz favor.", false], // one letter off, but the wrong person
    ["", false],
  ])("%s is %s", (answer, right) => expect(matchesSentence(answer, exercise)).toBe(right));
});

describe("writing check", () => {
  it("names what's missing, short texts and Brazilian forms", () => {
    const result = checkWriting(task, "Olá! Queria um suco.");
    expect(result.points.map((point) => point.found)).toEqual([true, true, false]);
    expect(result).toMatchObject({ words: 4, enoughWords: false });
    expect(result.slips[0].suggestion).toBe("sumo");
  });
  it("isn't fooled by words that differ only by an accent", () => {
    const found = (id: string, text: string) => checkWriting(findWriting(id)!, text).points.map((point) => point.found);
    expect(found("w_invite", "Olá Nia! Vou visitar as minhas primas ao Porto. Queres vir comigo?")).toEqual([true, true, false]);
    expect(found("w_invite", "Vou ao cinema às 18h30. Queres vir?")).toEqual([true, true, true]);
    expect(found("w_describe_person", "O João e o Rui.")[0]).toBe(false);
  });
  it("names a repeated Brazilian form once", () => expect(checkWriting(task, "Quero suco e mais Suco").slips).toHaveLength(1));
  it("matches whole words only", () => expect(checkWriting(task, "Ola").points[0].found).toBe(true));
});

describe("AI writing feedback", () => {
  it("asks for clues without the answer, and hides a quote the learner never wrote", async () => {
    const mock = model({ understood: true, good: "Clear order.", clues: [{ quote: "um torrada", clue: "Is torrada masculine?" }, { quote: "comboio", clue: "?" }] });
    const result = await writingClues({ model: mock, task, text: "Queria um torrada." });
    expect(result.clues).toEqual([{ quote: "um torrada", clue: "Is torrada masculine?" }, { quote: "", clue: "?" }]);
    expect(writingPrompt("clues", task, "A1")).toContain("Do not write the corrected Portuguese anywhere");
  });
  it("flags Brazilian forms in the AI's own correction", async () => {
    const result = await writingCorrection({ model: model({ corrected: "Queria um suco.", changes: [] }), task, text: "Queria um sumo." });
    expect(result.slips).toHaveLength(1);
  });
});

it("gives the writing tutor the workshop level even when the daily path is A1", async () => {
  const mock = model({ understood: true, good: "The distinction is clear.", clues: [] });
  const task = findWriting("write_qualified_agreement")!;
  await writingClues({ model: mock, task, text: "Não que eu discorde." });
  expect(JSON.stringify(mock.doGenerateCalls[0].prompt)).toContain("at level C2");
});
