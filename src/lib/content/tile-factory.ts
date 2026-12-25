import { findBrazilianForms } from "@/lib/language/ptpt";
import type { CefrLevel } from "@/lib/domain";
import type { BankEntry, BankKind, BankLevel } from "./bank";
import type { PictureName } from "./pictures";
import type { ChainLink, DominoEnd, DominoSet, TileDeck, TilePair } from "./tiles";

/**
 * Single-source-of-truth builders for creating Memory cards, Word Pairs tiles,
 * Domino ends/sets, and Sentence Chain links whenever new words or phrases are added.
 *
 * Pure and side-effect free: nothing is persisted or published automatically.
 * Call `validateGameBatch` (or run `npm test`) before shipping new items.
 */

export type NounFit = "m" | "f" | "mp" | "fp";

export interface WordItemInput {
  /** Stable id (never reuse or rename after release — review dates use it). */
  id: string;
  /** Standard European Portuguese word or short phrase (e.g. "Café" or "o prato"). */
  pt: string;
  /** English meaning. */
  en: string;
  /** Plain hint shown after a first miss. */
  clue: string;
  /** Optional override for TTS playback (defaults to `pt`). */
  spoken?: string;
  /** Picture key from `PICTURES` / `ART_PICTURES`. */
  icon?: PictureName;
  /** Verified Infopédia or Priberam dictionary URL, only if read by hand. */
  checkedAt?: string;
  /**
   * Optional grammar slot for auto-generating a Domino ending.
   * For nouns, pass "m" | "f" | "mp" | "fp" (or infer from a leading o/a/os/as).
   * Pass any custom fit key for verb/preposition domino sets.
   */
  fit?: string;
  /** Optional Portuguese ending text for dominoes (defaults to `pt` lowercased without leading article). */
  dominoPt?: string;
  /** Optional English gloss for dominoes (defaults to `en` lowercased). */
  dominoEn?: string;
  /** Optional bank metadata when building a `BankEntry`. */
  bank?: { kind: BankKind; level: BankLevel };
}

export interface PhraseItemInput {
  id: string;
  /** Left tile half (Portuguese). */
  left: string;
  /** Right tile half (Portuguese phrase completion or English meaning). */
  right: string;
  /** Full English meaning. */
  en: string;
  /** Optional override for TTS playback (defaults to `${left} ${right}`). */
  spoken?: string;
  /** Optional hint shown after a first miss. */
  clue?: string;
  /** Picture key from `PICTURES` / `ART_PICTURES`. */
  icon?: PictureName;
  checkedAt?: string;
  /** Optional sentence-chain metadata for building a `ChainLink`. */
  chain?: { rule: string; note: string };
}

export interface DominoConfig {
  id: string;
  title: string;
  level: CefrLevel;
  goal: string;
  lesson?: string;
  /** Openings per fit key (e.g. `{ m: [{ pt: "o", en: "the", fit: "m" }] }`). Defaults to o/a/os/as when only noun fits are used. */
  openings?: readonly DominoEnd[];
  clues: Readonly<Record<string, string>>;
}

export interface GameBatchInput {
  id: string;
  group: TileDeck["group"];
  title: string;
  goal: string;
  rightLang: TileDeck["rightLang"];
  showEnglish?: boolean;
  /** Optional prefix applied when an item id does not already contain ":". */
  idPrefix?: string;
  items: readonly WordItemInput[];
  /** When set, also generates a matching `DominoSet` from items that have a fit (or inferred article). */
  dominoes?: DominoConfig;
}

export interface GameItemIssue {
  code:
    | "brazilian_form"
    | "duplicate_id"
    | "duplicate_left"
    | "duplicate_right"
    | "duplicate_icon"
    | "missing_icon"
    | "missing_clue"
    | "bad_checked_at"
    | "domino_fit_missing"
    | "domino_too_few"
    | "domino_duplicate_ending"
    | "domino_missing_clue";
  itemId?: string;
  message: string;
}

export interface CreatedGameItem {
  pair: TilePair;
  dominoEnd: DominoEnd | null;
  bankEntry: BankEntry | null;
}

export interface CreatedGameBatch {
  deck: TileDeck;
  dominoSet: DominoSet | null;
  pictures: Readonly<Record<string, PictureName>>;
  issues: GameItemIssue[];
}

const ARTICLES: Readonly<Record<string, NounFit>> = {
  o: "m",
  a: "f",
  os: "mp",
  as: "fp",
};

const DEFAULT_NOUN_OPENINGS: Record<NounFit, DominoEnd> = {
  m: { pt: "o", en: "the", fit: "m" },
  f: { pt: "a", en: "the", fit: "f" },
  mp: { pt: "os", en: "the", fit: "mp" },
  fp: { pt: "as", en: "the", fit: "fp" },
};

const DICTIONARY_URL = /^https:\/\/(www\.infopedia\.pt|dicionario\.priberam\.org)\//;

function withPrefix(id: string, prefix?: string): string {
  if (!prefix || id.includes(":")) return id;
  return `${prefix}:${id}`;
}

/** Strips a leading definite article (`o`, `a`, `os`, `as`) and returns both the stem and inferred noun fit. */
export function parseArticle(text: string): { stem: string; fit: NounFit | null } {
  const trimmed = text.trim();
  const match = /^(o|a|os|as)\s+(.+)$/iu.exec(trimmed);
  if (!match) return { stem: trimmed, fit: null };
  return { stem: match[2].trim(), fit: ARTICLES[match[1].toLowerCase()] ?? null };
}

/** Creates a `TilePair`, optional `DominoEnd`, and optional `BankEntry` from a single word definition. */
export function createGameItem(input: WordItemInput, options?: { idPrefix?: string; pictureMap?: Readonly<Record<string, PictureName | undefined>> }): CreatedGameItem {
  const id = withPrefix(input.id, options?.idPrefix);
  const icon = input.icon ?? options?.pictureMap?.[id];
  const pair: TilePair = {
    id,
    left: input.pt,
    right: input.en,
    en: input.en,
    spoken: input.spoken ?? input.pt,
    clue: input.clue,
    ...(icon && { icon }),
    ...(input.checkedAt && { checkedAt: input.checkedAt }),
  };

  const parsed = parseArticle(input.pt);
  const fit = input.fit ?? parsed.fit;
  const dominoEnd: DominoEnd | null = fit
    ? {
        pt: input.dominoPt ?? parsed.stem.toLowerCase(),
        en: input.dominoEn ?? input.en.toLowerCase(),
        fit,
      }
    : null;

  const bankEntry: BankEntry | null = input.bank
    ? { ...pair, kind: input.bank.kind, level: input.bank.level }
    : null;

  return { pair, dominoEnd, bankEntry };
}

/** Creates a `TilePair` (and optional `ChainLink` for sentence dominoes) from a two-part phrase. */
export function createPhraseItem(input: PhraseItemInput, options?: { idPrefix?: string; pictureMap?: Readonly<Record<string, PictureName | undefined>> }): { pair: TilePair; chainLink: ChainLink | null } {
  const id = withPrefix(input.id, options?.idPrefix);
  const icon = input.icon ?? options?.pictureMap?.[id];
  const clue = input.clue ?? `Together they mean “${input.en}”.`;
  const pair: TilePair = {
    id,
    left: input.left,
    right: input.right,
    en: input.en,
    spoken: input.spoken ?? `${input.left} ${input.right}`,
    clue,
    ...(icon && { icon }),
    ...(input.checkedAt && { checkedAt: input.checkedAt }),
  };
  const chainLink: ChainLink | null = input.chain
    ? { rule: input.chain.rule, words: input.right, clue, note: input.chain.note }
    : null;
  return { pair, chainLink };
}

/** Builds a `DominoSet` directly from created items. Automatically uses `o/a/os/as` openings for noun fits when none are passed. */
export function createDominoSet(config: DominoConfig, endings: readonly DominoEnd[]): DominoSet {
  const usedFits = [...new Set(endings.map((end) => end.fit))];
  const openings: readonly DominoEnd[] =
    config.openings ??
    usedFits
      .filter((fit): fit is NounFit => fit in DEFAULT_NOUN_OPENINGS)
      .map((fit) => DEFAULT_NOUN_OPENINGS[fit]);

  return {
    id: config.id,
    title: config.title,
    level: config.level,
    goal: config.goal,
    ...(config.lesson && { lesson: config.lesson }),
    openings,
    endings,
    clues: config.clues,
  };
}

/** Validates a deck and optional domino set against the repository's European Portuguese and uniqueness rules. */
export function validateGameBatch(deck: TileDeck, dominoSet: DominoSet | null = null): GameItemIssue[] {
  const issues: GameItemIssue[] = [];
  const seenIds = new Set<string>();
  const seenLeft = new Set<string>();
  const seenRight = new Set<string>();
  const seenIcons = new Set<string>();

  for (const pair of deck.pairs) {
    if (seenIds.has(pair.id.toLowerCase())) issues.push({ code: "duplicate_id", itemId: pair.id, message: `Duplicate id: ${pair.id}` });
    seenIds.add(pair.id.toLowerCase());

    if (seenLeft.has(pair.left.toLowerCase())) issues.push({ code: "duplicate_left", itemId: pair.id, message: `Duplicate left text: ${pair.left}` });
    seenLeft.add(pair.left.toLowerCase());

    if (seenRight.has(pair.right.toLowerCase())) issues.push({ code: "duplicate_right", itemId: pair.id, message: `Duplicate right text: ${pair.right}` });
    seenRight.add(pair.right.toLowerCase());

    if (!pair.icon) issues.push({ code: "missing_icon", itemId: pair.id, message: `Missing picture icon for ${pair.id}` });
    else if (seenIcons.has(pair.icon)) issues.push({ code: "duplicate_icon", itemId: pair.id, message: `Duplicate icon "${pair.icon}" on ${pair.id}` });
    else seenIcons.add(pair.icon);

    if (!pair.clue?.trim()) issues.push({ code: "missing_clue", itemId: pair.id, message: `Missing clue for ${pair.id}` });
    if (pair.checkedAt && !DICTIONARY_URL.test(pair.checkedAt)) {
      issues.push({ code: "bad_checked_at", itemId: pair.id, message: `checkedAt must be an Infopédia or Priberam URL: ${pair.checkedAt}` });
    }

    for (const hit of findBrazilianForms(`${pair.left} ${pair.spoken}`)) {
      issues.push({ code: "brazilian_form", itemId: pair.id, message: `Possible Brazilian form "${hit.found}" (try ${hit.suggestion})` });
    }
  }

  if (dominoSet) {
    const openingFits = new Set(dominoSet.openings.map((end) => end.fit));
    const endingFits = new Set(dominoSet.endings.map((end) => end.fit));
    const seenEndings = new Set<string>();

    for (const end of dominoSet.endings) {
      const key = end.pt.toLowerCase();
      if (seenEndings.has(key)) issues.push({ code: "domino_duplicate_ending", message: `Duplicate domino ending: ${end.pt}` });
      seenEndings.add(key);
      if (!openingFits.has(end.fit)) issues.push({ code: "domino_fit_missing", message: `Ending "${end.pt}" uses fit "${end.fit}" with no opening` });
      for (const hit of findBrazilianForms(end.pt)) {
        issues.push({ code: "brazilian_form", message: `Possible Brazilian form "${hit.found}" in domino ending "${end.pt}" (try ${hit.suggestion})` });
      }
    }
    for (const fit of openingFits) {
      if (!endingFits.has(fit)) issues.push({ code: "domino_fit_missing", message: `Opening fit "${fit}" has no endings` });
      if (!dominoSet.clues[fit]?.trim()) issues.push({ code: "domino_missing_clue", message: `Missing domino clue for fit "${fit}"` });
      const count = dominoSet.endings.filter((end) => end.fit === fit).length;
      if (count < 3) issues.push({ code: "domino_too_few", message: `Domino fit "${fit}" has ${count} ending(s); need at least 3` });
    }
  }

  return issues;
}

/**
 * Generates a Memory/Word Pairs `TileDeck`, optional `DominoSet`, picture map, and validation issues
 * from a single list of words or phrases.
 */
export function createGameBatch(input: GameBatchInput, pictureMap?: Readonly<Record<string, PictureName | undefined>>): CreatedGameBatch {
  const created = input.items.map((item) => createGameItem(item, { idPrefix: input.idPrefix, pictureMap }));
  const pairs = created.map((entry) => entry.pair);
  const deck: TileDeck = {
    id: input.id,
    group: input.group,
    title: input.title,
    goal: input.goal,
    rightLang: input.rightLang,
    ...(input.showEnglish && { showEnglish: true }),
    pairs,
  };

  const pictures: Record<string, PictureName> = {};
  for (const pair of pairs) {
    if (pair.icon) pictures[pair.id] = pair.icon;
  }

  const endings = created.flatMap((entry) => (entry.dominoEnd ? [entry.dominoEnd] : []));
  const dominoSet = input.dominoes ? createDominoSet(input.dominoes, endings) : null;
  const issues = validateGameBatch(deck, dominoSet);

  return { deck, dominoSet, pictures, issues };
}
