import { z } from "zod";
import { ART_PICTURES, type ArtPicture } from "@/lib/content/pictures";
import { createGameItem } from "@/lib/content/tile-factory";
import type { TilePair } from "@/lib/content/tiles";

const text = z.string().trim().min(1).max(80).transform(value => value.normalize("NFC").replace(/\s+/g, " "));
export const vocabulary = z.array(z.object({
  pt: text, en: text,
  localImage: z.string().max(360000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/).optional(),
  icon: z.custom<ArtPicture>(v => typeof v === "string" && Object.hasOwn(ART_PICTURES, v)),
}));
export type Entry = z.infer<typeof vocabulary>[number];

export function addEntry(entries: Entry[], input: Entry) {
  const [item] = vocabulary.parse([input]);
  if (entries.some(e => e.pt.toLowerCase() === item.pt.toLowerCase() || e.en.toLowerCase() === item.en.toLowerCase()))
    throw new Error("Each side needs a unique word or phrase. Remove the earlier pair to replace it.");
  return [item, ...entries];
}

// Fill small personal decks with distinct examples so the first addition is playable.
export function personalPairs(entries: Entry[], examples: readonly TilePair[]): TilePair[] {
  const pairs: TilePair[] = entries.map(item => ({ localImage: item.localImage, ...createGameItem({
    ...item, id: "local:" + item.pt, clue: "Look for the matching translation.",
  }).pair }));
  for (const example of examples) {
    if (pairs.length >= 8) break;
    if (!pairs.some(p => p.left.toLowerCase() === example.left.toLowerCase() || p.right.toLowerCase() === example.right.toLowerCase()))
      pairs.push(example);
  }
  return pairs;
}
