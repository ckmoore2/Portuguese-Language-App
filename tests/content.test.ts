import { describe, expect, it } from "vitest";
import { ALOUD_ROUNDS, findAloud, usefulLines } from "@/lib/content/aloud";
import { FACTS, factsForRegion } from "@/lib/content/facts";
import { FREE_RESOURCES } from "@/lib/content/free-resources";
import { ADVANCED } from "@/lib/content/advanced";
import { CHECKPOINTS, EXTENSIONS } from "@/lib/content/extensions";
import { LESSONS } from "@/lib/content/lessons";
import { itemsForRegion, MISSIONS } from "@/lib/content/missions";
import { REGION_PROFILES } from "@/lib/content/regions";
import { STORIES } from "@/lib/content/stories";
import { UNITS } from "@/lib/content/curriculum";
import { WRITING_TASKS } from "@/lib/content/writing";
import { MISSION_TYPES, REGIONS } from "@/lib/domain";
import { composeOrder } from "@/lib/game/engine";
import { checkTyped, findBrazilianForms, normalize } from "@/lib/language/ptpt";
import { matchesSentence, tilesFor } from "@/lib/study/practice";
import { checkWriting } from "@/lib/study/writing";

const allStories = [...STORIES, ...ADVANCED.map(unit => unit.story)];
const allWriting = [...WRITING_TASKS, ...ADVANCED.map(unit => unit.writing)];
const missions = Object.values(MISSIONS);

describe("teaching content", () => {
  it("contains no flagged Brazilian forms", () => {
    const portuguese = [
      ...missions.flatMap((m) => m.items.map((i) => i.phrase)),
      ...[...LESSONS, ...EXTENSIONS, ...CHECKPOINTS].flatMap((l) => [...l.examples, ...(l.sound?.words ?? [])].map((e) => e.pt)),
      ...[...LESSONS, ...EXTENSIONS, ...CHECKPOINTS].flatMap((l) => l.practice.flatMap((x) => (x.kind === "choose" ? [x.prompt.replace("___", x.answer)] : [x.pt, ...x.accept]))),
      ...allWriting.flatMap((task) => task.model.map((line) => line.pt)),
      ...allStories.flatMap((s) => s.lines.map((l) => l.pt)),
      ...FACTS.map((f) => f.phrase.pt),
      ...REGIONS.flatMap((r) => REGION_PROFILES[r].localWords.map((w) => w.pt)),
    ];
    for (const text of portuguese) expect(findBrazilianForms(text), text).toEqual([]);
  });

  it("has unique ids across missions and lessons, because reviews and trouble spots look things up by id", () => {
    const ids = [...missions.flatMap((m) => m.items.map((i) => i.id)), ...[...LESSONS, ...EXTENSIONS, ...CHECKPOINTS].map((l) => l.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(REGIONS)("gives %s enough distinct items, labels and pictures for every round", (region) => {
    for (const mission of missions) {
      const items = itemsForRegion(mission, region);
      expect(items.length).toBeGreaterThanOrEqual(8);
      // Two look-alike pictures or matching captions would make "find the picture" unfair.
      expect(new Set(items.map((i) => i.icon)).size, `${mission.type} icons`).toBe(items.length);
      expect(new Set(items.map((i) => i.en)).size).toBe(items.length);
      expect(new Set(items.map((i) => normalize(i.label))).size).toBe(items.length);
    }
  });

  it("connects every workshop to a unique reading and level-matched writing task", () => {
    expect(ADVANCED.map(u => u.lesson.id)).toEqual(EXTENSIONS.map(l => l.id));
    const ids = [...allStories, ...allWriting, ...LESSONS, ...EXTENSIONS, ...CHECKPOINTS].map(item => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { story, writing, lesson } of ADVANCED) {
      expect(writing.level).toBe(lesson.level);
      expect(story.lines.map(line => line.pt).join(" ").length).toBeLessThanOrEqual(400);
      expect(story.question.options[story.question.answer]).toBeTruthy();
      expect(writing.model.map(line => line.pt).join(" ").length).toBeLessThanOrEqual(800);
    }
  });

  it("only glosses words that appear in the story", () => {
    for (const story of allStories) {
      const words = new Set(story.lines.flatMap((l) => l.pt.toLowerCase().match(/\p{L}+(?:-\p{L}+)*/gu) ?? []));
      for (const word of Object.keys(story.glosses)) expect(words.has(word), `${story.id}: ${word}`).toBe(true);
    }
  });

  it("puts every lesson, mission, story and writing task in exactly one unit", () => {
    const sorted = (ids: readonly string[]) => [...ids].sort();
    expect(sorted(UNITS.flatMap((unit) => unit.lessons))).toEqual(sorted(LESSONS.map((lesson) => lesson.id)));
    expect(sorted(UNITS.map((unit) => unit.mission))).toEqual(sorted(MISSION_TYPES));
    expect(sorted(UNITS.map((unit) => unit.story))).toEqual(sorted(STORIES.map((story) => story.id)));
    expect(sorted(UNITS.map((unit) => unit.writing))).toEqual(sorted(WRITING_TASKS.map((task) => task.id)));
    expect(UNITS.map((unit) => unit.level)).toEqual(sorted(UNITS.map((unit) => unit.level)));
  });

  it("gives every lesson four exercises that can be answered, with wrong choices that are wrong", () => {
    for (const lesson of [...LESSONS, ...EXTENSIONS, ...CHECKPOINTS]) {
      expect(lesson.practice, lesson.id).toHaveLength(4);
      for (const exercise of lesson.practice) {
        if (exercise.kind === "choose") {
          expect(exercise.prompt.split("___"), exercise.prompt).toHaveLength(2);
          expect(new Set([exercise.answer, ...exercise.wrong]).size).toBe(exercise.wrong.length + 1);
          // Every clue should guide, not give the answer away.
          expect(normalize(exercise.rule).split(" "), exercise.rule).not.toContain(normalize(exercise.answer).split(" ").length === 1 && exercise.answer.length > 3 ? normalize(exercise.answer) : "");
        } else {
          expect(matchesSentence(exercise.pt, exercise)).toBe(true);
          expect(matchesSentence(exercise.en, exercise)).toBe(false);
        }
        if (exercise.kind === "build") {
          const tiles = tilesFor(exercise, 1);
          expect(tiles).toHaveLength(exercise.pt.split(" ").length + exercise.extra.length);
          for (const extra of exercise.extra) expect(exercise.pt.toLowerCase().replace(/[^\p{L}\s-]/gu, "").split(" "), exercise.pt).not.toContain(extra.toLowerCase());
        }
      }
    }
  });

  it("gives every unit a speaking task, with lines already taught and less time each turn", () => {
    for (const [index, unit] of UNITS.entries()) {
      const task = findAloud(unit.id);
      const taught = UNITS.slice(0, index + 1).flatMap((entry) => entry.lessons);
      expect(task, unit.id).toBeDefined();
      expect(new Set(task!.cues).size).toBe(3);
      for (const [lessonId] of task!.lines) expect(taught, `${unit.id}: ${lessonId}`).toContain(lessonId);
      expect(usefulLines(task!).every(Boolean), unit.id).toBe(true);
    }
    expect([...ALOUD_ROUNDS]).toEqual([...ALOUD_ROUNDS].sort((a, b) => b - a));
    expect(findAloud("constructor")).toBeUndefined();
  });

  it("finds every point in its own model answers, and none in an empty message", () => {
    for (const task of allWriting) {
      const text = task.model.map((line) => line.pt).join(" ");
      const result = checkWriting(task, text);
      expect(result.points.filter((point) => !point.found).map((point) => point.ask), task.id).toEqual([]);
      expect(result.enoughWords, task.id).toBe(true);
      expect(checkWriting(task, "").points.some((point) => point.found)).toBe(false);
    }
  });

  it("keeps words in one mission far enough apart to grade", () => {
    for (const mission of missions) {
      for (const a of mission.items) for (const b of mission.items) {
        if (a.id !== b.id && a.en !== b.en) expect(checkTyped(a.phrase, b.phrase), `${a.phrase} / ${b.phrase}`).toBe("wrong");
      }
    }
  });

  it("sources every fact and offers local ones first", () => {
    for (const fact of FACTS) expect(fact.sources.length).toBeGreaterThan(0);
    expect(factsForRegion("porto")[0].regions).toContain("porto");
    expect(factsForRegion("porto").some((f) => f.id === "navegante")).toBe(false);
  });

  it("lists each free resource once, over a secure link", () => {
    const urls = FREE_RESOURCES.map((resource) => resource.link.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const url of urls) expect(new URL(url).protocol, url).toBe("https:");
  });

  it("builds natural orders", () => {
    const cafe = MISSIONS.cascading_cafe;
    const pick = (...ids: string[]) => ids.map((id) => cafe.items.find((i) => i.id === id)!);
    expect(composeOrder(cafe, pick("cafe", "torrada", "pastel_nata"))).toMatchObject({
      pt: "Queria um café, uma torrada e um pastel de nata, se faz favor.",
      en: "I'd like an espresso, buttered toast and a custard tart, please.",
    });
  });
});
