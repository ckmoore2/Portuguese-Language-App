import { describe, expect, it } from "vitest";
import { FACTS, factsForRegion } from "@/lib/content/facts";
import { LESSONS } from "@/lib/content/lessons";
import { itemsForRegion, MISSIONS } from "@/lib/content/missions";
import { REGION_PROFILES } from "@/lib/content/regions";
import { STORIES } from "@/lib/content/stories";
import { REGIONS } from "@/lib/domain";
import { composeOrder } from "@/lib/game/engine";
import { findBrazilianForms, normalize } from "@/lib/language/ptpt";

const missions = Object.values(MISSIONS);

describe("teaching content", () => {
  it("contains no flagged Brazilian forms", () => {
    const portuguese = [
      ...missions.flatMap((m) => m.items.map((i) => i.phrase)),
      ...LESSONS.flatMap((l) => [...l.examples, ...l.sound.words].map((e) => e.pt)),
      ...STORIES.flatMap((s) => s.lines.map((l) => l.pt)),
      ...FACTS.map((f) => f.phrase.pt),
      ...REGIONS.flatMap((r) => REGION_PROFILES[r].localWords.map((w) => w.pt)),
    ];
    for (const text of portuguese) expect(findBrazilianForms(text), text).toEqual([]);
  });

  it("has unique item ids across missions, because reviews look items up by id", () => {
    const ids = missions.flatMap((m) => m.items.map((i) => i.id));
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

  it("only glosses words that appear in the story", () => {
    for (const story of STORIES) {
      const words = new Set(story.lines.flatMap((l) => l.pt.toLowerCase().match(/\p{L}+/gu) ?? []));
      for (const word of Object.keys(story.glosses)) expect(words.has(word), `${story.id}: ${word}`).toBe(true);
    }
  });

  it("sources every fact and offers local ones first", () => {
    for (const fact of FACTS) expect(fact.sources.length).toBeGreaterThan(0);
    expect(factsForRegion("porto")[0].regions).toContain("porto");
    expect(factsForRegion("porto").some((f) => f.id === "navegante")).toBe(false);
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
