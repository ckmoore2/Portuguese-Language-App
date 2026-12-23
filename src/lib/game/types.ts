import type { MissionType, Region } from "@/lib/domain";

/**
 * A mission is data. The engine turns it into rounds and one component plays them,
 * so a new game needs a new entry in content/missions.ts and no new code.
 */
export const ACTIVITY_KINDS = [
  "say_item", // app highlights an item -> learner says its name
  "read_select", // app shows the words -> learner picks the matching picture
  "hear_select", // app says the item -> learner picks it from the menu
  "read_order", // app shows a whole order in Portuguese -> learner selects every item
  "say_order", // app shows an order in English -> learner says it in Portuguese
  "hear_order", // app says a whole order -> learner selects every item
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** One finished round, as saved with each mission. */
export interface CompletedRound {
  kind: ActivityKind;
  itemIds: string[];
  /** Null when the round was self-rated, skipped, or turned into a different exercise. */
  score: number | null;
  /** Spoken, recorded and judged by the learner. Has no score, but it counts as practice. */
  selfRated?: boolean;
}

export interface MissionItem {
  id: string;
  /** What is printed on the menu or board. */
  label: string;
  /** How it sits inside a sentence, with its article when it needs one. */
  phrase: string;
  /** English for the menu gloss and for English prompts. */
  en: string;
  icon: IconName;
  note?: string;
  /** Text for speech when the printed form would be misread. */
  spoken?: string;
  /** Omitted means every region. */
  regions?: readonly Region[];
  /** Dictionary headword, used to build lookup links. */
  headword: string;
  /** Source that confirmed this entry on FACTS_CHECKED_ON. Missing means it still needs a native reviewer. */
  checkedAt?: string;
}

export interface Objective {
  id: string;
  title: string;
  activities: ReadonlyArray<{ kind: ActivityKind; rounds: number }>;
}

export interface Mission {
  type: MissionType;
  title: string;
  /** "Mission type" in the brief, e.g. "Utilizing a menu". */
  skill: string;
  learningGoal: string;
  board: string;
  /** The same task away from the screen, for someone in Portugal and for someone who isn't there yet. */
  realLife: { inPortugal: string; anywhere: string };
  objectives: readonly Objective[];
  order: { ptIntro: string; ptClose: string; enIntro: string; enClose: string };
  items: readonly MissionItem[];
}

export type IconName =
  | "espresso" | "milkyCup" | "tallGlass" | "tea" | "juice" | "water" | "beer" | "toast" | "sandwich" | "melt"
  | "tart" | "soup" | "fish" | "cake" | "pot" | "wine" | "stack" | "sweet"
  | "ticket" | "roundTrip" | "card" | "calendar" | "clock" | "receipt" | "map" | "plane" | "city" | "train"
  | "balcony" | "elevator" | "garage" | "kitchen" | "ac" | "heating" | "bed" | "bath" | "washer"
  | "bandage" | "sun" | "thermometer" | "toothbrush" | "toothpaste" | "syrup" | "eye" | "cream" | "bug"
  | "tomato" | "apple" | "eggs" | "lettuce" | "milk" | "chicken" | "carrot" | "loaf" | "cheese" | "bag"
  | "numberTicket" | "stamp" | "appointment" | "form" | "birth" | "address" | "taxNumber" | "translation"
  | "headache" | "throat" | "stomach" | "back" | "tooth" | "dizzy" | "nose" | "allergy" | "cough"
  | "cooking" | "music" | "painting" | "reading" | "travel" | "cycling" | "movies" | "chess" | "hiking" | "photo"
  | "idCard" | "people" | "birthday" | "flag" | "mailbox" | "phone" | "atSign" | "briefcase" | "ring" | "passport"
  | "treeMother" | "treeFather" | "treeSister" | "treeBrother" | "treeWife" | "treeHusband" | "treeDaughter" | "treeSon" | "treeGrandparents" | "treeAunt"
  | "alarm" | "shower" | "shirt" | "bus" | "cutlery" | "dog" | "television" | "moon"
  | "jacket" | "pants" | "dress" | "skirt" | "shoes" | "sweater" | "boots" | "hat" | "suit" | "tie"
  | "ahead" | "turnRight" | "turnLeft" | "crossing" | "stairs" | "downhill" | "bridge" | "uTurn" | "trafficLight" | "park"
  | "mail" | "printer" | "pen" | "boss" | "presentation" | "handshake";
