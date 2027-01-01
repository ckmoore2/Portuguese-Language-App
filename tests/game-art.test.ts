import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { expect, it } from "vitest";
import { BANK, openPacks } from "@/lib/content/bank";
import { sheets, watercolorCell } from "@/lib/content/watercolors";
import { rotate } from "@/lib/game/rotation";

const asset = (file: string) => readFileSync("public/images/tiles/" + file);

it("keeps the approved frames, sheet layouts and vocabulary meanings paired", () => {
  const files = ["blue.webp", "red.webp", "gold.webp", "jade.webp", "ivory.webp",
    ...Object.keys(sheets).map(key => key + ".png")];
  const artwork = Object.fromEntries(files.map(file => [file, createHash("sha256").update(asset(file)).digest("hex")]));
  const labels = BANK.flatMap(pack => pack.entries.map(e =>
    [e.id, e.spoken, e.en, e.icon].join(" | "))).sort();
  expect({ artwork, labels, sheets }).toMatchSnapshot();
});

it("decodes every frame and checks each watercolor cell for contrast, scale and distinct imagery", async () => {
  for (const frame of ["blue", "red", "gold", "jade", "ivory"]) {
    const image = sharp(asset(frame + ".webp"));
    const { width, height } = await image.metadata();
    expect(width).toBeGreaterThanOrEqual(1200);
    expect(width / height).toBeCloseTo(frame === "ivory" ? 1.5 : 0.75, 2);
    expect((await image.stats()).entropy).toBeGreaterThan(1);
  }
  const seen = new Set<string>();
  for (const [sheet, names] of Object.entries(sheets)) {
    expect(names).toHaveLength(9);
    const image = sharp(asset(sheet + ".png"));
    const { width, height } = await image.metadata();
    expect(width).toBe(height);
    const size = Math.floor(width / 3);
    expect(size).toBeGreaterThanOrEqual(300);
    for (const [i, name] of names.entries()) {
      expect(watercolorCell(name)).toEqual({ src: "/images/tiles/" + sheet + ".png", cell: i });
      const pixels = await image.clone().extract({ left: i % 3 * size, top: Math.floor(i / 3) * size,
        width: size, height: size }).greyscale().raw().toBuffer();
      const ink = pixels.filter(value => value < 210).length / pixels.length;
      expect(ink, name).toBeGreaterThan(0.025);
      expect(ink, name).toBeLessThan(0.86);
      const digest = createHash("sha256").update(pixels).digest("hex");
      expect(seen.has(digest), name).toBe(false);
      seen.add(digest);
    }
  }
});

it("deals rotating words and phrases with the same pictures as the released bank", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  const packs = openPacks(now);
  for (const kind of ["words", "sentences"] as const) {
    const featured = packs.find(pack => pack.from === "2026-12-28" && pack.kind === kind)!;
    const boards = new Set<string>();
    for (let seed = 0; seed < 12; seed++) {
      const [board] = rotate(packs, [], "A1", kind, now, seed);
      expect(board.filter(item => featured.entries.includes(item)).length).toBeGreaterThanOrEqual(3);
      expect(board.every(item => item.icon && packs.some(pack => pack.entries.includes(item)))).toBe(true);
      boards.add(board.map(item => item.id).sort().join());
    }
    expect(boards.size).toBeGreaterThan(1);
  }
});

it("pairs every new word with a sentence, a working visual and both game formats", async () => {
  const { symbols } = await import("@/components/games/tiles/ConceptArt");
  const { expansion } = await import("@/lib/content/expanded-bank");
  const { buildPairRounds, dealMemory } = await import("@/lib/game/tiles");
  for (const level of ["A1", "A2", "B1"] as const) {
    const [words, sentences] = expansion(level);
    expect(words.entries).toHaveLength(100);
    expect(sentences.entries).toHaveLength(100);
    words.entries.forEach((word, i) => {
      const sentence = sentences.entries[i];
      expect(sentence.spoken).toBe(sentence.left + " " + sentence.right);
      expect(sentence.icon).toBe(word.icon);
      const picture = word.icon!;
      expect(watercolorCell(picture) ?? symbols[picture.slice("concept:".length)], word.left).toBeTruthy();
    });
    for (const pack of [words, sentences]) {
      const cards = dealMemory(pack.entries, 100, 42);
      const rounds = buildPairRounds(pack.entries, 42);
      expect(cards).toHaveLength(200);
      for (const entry of pack.entries) {
        expect(cards.filter(c => c.pair === entry)).toHaveLength(2);
        expect(rounds.some(r => r.left.includes(entry) && r.right.includes(entry))).toBe(true);
      }
    }
  }
});
