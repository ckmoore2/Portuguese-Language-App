import { describe, expect, it } from "vitest";
import { createDominoSet, createGameBatch, createGameItem, createPhraseItem, parseArticle, validateGameBatch } from "@/lib/content/tile-factory";
import { buildPairRounds, dealDominoes, dealMemory, isDone, joins, layDomino } from "@/lib/game/tiles";

describe("tile factory", () => {
  it("strips leading articles and infers noun fit for dominoes", () => {
    expect(parseArticle("o café")).toEqual({ stem: "café", fit: "m" });
    expect(parseArticle("A casa")).toEqual({ stem: "casa", fit: "f" });
    expect(parseArticle("os sapatos")).toEqual({ stem: "sapatos", fit: "mp" });
    expect(parseArticle("as chaves")).toEqual({ stem: "chaves", fit: "fp" });
    expect(parseArticle("manhã")).toEqual({ stem: "manhã", fit: null });
  });

  it("creates a memory/pairs TilePair, DominoEnd, and BankEntry from one word definition", () => {
    const created = createGameItem(
      { id: "praia", pt: "a praia", en: "the beach", clue: "Sunny coastline.", icon: "Waves", bank: { kind: "words", level: "A1" } },
      { idPrefix: "demo" },
    );
    expect(created.pair).toEqual({
      id: "demo:praia",
      left: "a praia",
      right: "the beach",
      en: "the beach",
      spoken: "a praia",
      clue: "Sunny coastline.",
      icon: "Waves",
    });
    expect(created.dominoEnd).toEqual({ pt: "praia", en: "the beach", fit: "f" });
    expect(created.bankEntry).toMatchObject({ id: "demo:praia", kind: "words", level: "A1" });
  });

  it("creates a phrase TilePair and ChainLink from one two-part phrase definition", () => {
    const { pair, chainLink } = createPhraseItem(
      {
        id: "bom_dia",
        left: "bom",
        right: "dia",
        en: "good morning",
        icon: "Sunrise",
        chain: { rule: "greeting", note: "Used until lunch." },
      },
      { idPrefix: "phrase" },
    );
    expect(pair).toMatchObject({ id: "phrase:bom_dia", left: "bom", right: "dia", spoken: "bom dia", icon: "Sunrise" });
    expect(chainLink).toEqual({ rule: "greeting", words: "dia", clue: "Together they mean “good morning”.", note: "Used until lunch." });
  });

  it("builds playable Memory, Word Pairs, and Dominoes sets from one shared item list", () => {
    const batch = createGameBatch({
      id: "coastal_demo",
      group: "Illustrated",
      title: "Coastal demo",
      goal: "Match coastal words.",
      rightLang: "en",
      idPrefix: "coast",
      items: [
        { id: "barco", pt: "o barco", en: "boat", clue: "Floats on water.", icon: "Waves" },
        { id: "porto", pt: "o porto", en: "harbor", clue: "Where boats dock.", icon: "MapPin" },
        { id: "faro", pt: "o farol", en: "lighthouse", clue: "Guides ships.", icon: "Lightbulb" },
        { id: "praia", pt: "a praia", en: "beach", clue: "Sandy coast.", icon: "sun" },
        { id: "onda", pt: "a onda", en: "wave", clue: "Rolls onto shore.", icon: "Wind" },
        { id: "areia", pt: "a areia", en: "sand", clue: "Under your feet.", icon: "Sparkles" },
      ],
      dominoes: {
        id: "coast_articles",
        title: "Coastal o or a",
        level: "A1",
        goal: "Join o or a with each coastal noun.",
        clues: { m: "Masculine noun.", f: "Feminine noun." },
      },
    });

    expect(batch.issues).toEqual([]);
    expect(batch.deck.pairs).toHaveLength(6);
    expect(Object.keys(batch.pictures)).toHaveLength(6);
    expect(batch.dominoSet?.openings.map((end) => end.pt)).toEqual(["o", "a"]);

    // Plugs straight into Memory, Word Pairs, and Dominoes engines
    expect(dealMemory(batch.deck.pairs, 4, 1)).toHaveLength(8);
    expect(buildPairRounds(batch.deck.pairs, 1).flatMap((round) => round.left)).toHaveLength(6);
    let table = dealDominoes(batch.dominoSet!, 1);
    while (!isDone(batch.dominoSet!, table)) {
      const next = table.hand.find((tile) => joins(table, tile))!;
      table = layDomino(batch.dominoSet!, table, next.id);
    }
    expect(table.line).toHaveLength(8);
  });

  it("flags Brazilian forms, duplicates, missing metadata, bad URLs, and short domino fits", () => {
    const batch = createGameBatch({
      id: "bad_batch",
      group: "Illustrated",
      title: "Bad batch",
      goal: "Test validation.",
      rightLang: "en",
      items: [
        { id: "dup", pt: "o ônibus", en: "bus", clue: " ", icon: "BusFront", checkedAt: "https://example.com/nope" },
        { id: "dup", pt: "o ônibus", en: "bus", clue: "Second copy", icon: "BusFront" },
        { id: "no_icon", pt: "a casa", en: "house", clue: "Home." },
      ],
      dominoes: {
        id: "short_domino",
        title: "Too short",
        level: "A1",
        goal: "Needs 3 endings per fit.",
        clues: { m: "Masculine." },
      },
    });
    const codes = new Set(batch.issues.map((issue) => issue.code));
    expect(codes.has("brazilian_form")).toBe(true);
    expect(codes.has("duplicate_id")).toBe(true);
    expect(codes.has("duplicate_left")).toBe(true);
    expect(codes.has("duplicate_right")).toBe(true);
    expect(codes.has("duplicate_icon")).toBe(true);
    expect(codes.has("missing_icon")).toBe(true);
    expect(codes.has("missing_clue")).toBe(true);
    expect(codes.has("bad_checked_at")).toBe(true);
    expect(codes.has("domino_too_few")).toBe(true);
    expect(codes.has("domino_missing_clue")).toBe(true);

    const standalone = createDominoSet(
      { id: "missing_opening", title: "Missing", level: "A1", goal: "Test", openings: [{ pt: "o", en: "the", fit: "m" }], clues: { m: "Masc." } },
      [{ pt: "casa", en: "house", fit: "f" }],
    );
    expect(validateGameBatch(batch.deck, standalone).some((issue) => issue.code === "domino_fit_missing")).toBe(true);
  });
});
