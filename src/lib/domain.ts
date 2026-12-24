import { z } from "zod";

/** Shared vocabulary for the whole app. Safe to import from client and server code. */
export const REGIONS = ["lisbon", "porto", "setubal", "coimbra", "algarve"] as const;
export const CEFR_LEVELS = ["A0", "A1", "A2", "B1", "B2"] as const;
export const TIMELINES = ["exploring", "within_6_months", "within_1_year", "later", "already_there"] as const;
export const MISSION_TYPES = [
  "sound_and_cognates",
  "cascading_cafe", "transit_ticket", "apartment_viewing", "pharmacy_visit",
  "market_day", "service_desk", "health_center", "meeting_people",
  "personal_details", "family_people", "daily_routine", "clothes_shop", "finding_way", "work_day",
] as const;
export const CONTEXT_CATEGORIES = ["relocation_goal", "neighborhood_interest", "lifestyle", "scenario"] as const;
export const EVENT_TYPES = [
  "grammar_error",
  "pronunciation_miss",
  // Added to the original spec: reading/listening mistakes fit none of its five types.
  "recognition_miss",
  "audio_replay",
  "lookup",
  "breakthrough",
] as const;
/** Study tasks saved beside missions. */
export const STUDY_KINDS = ["lesson", "story", "writing"] as const;
export const STYLES = ["rules", "examples", "comparisons"] as const;

export const regionSchema = z.enum(REGIONS);
export const missionTypeSchema = z.enum(MISSION_TYPES);

export type Region = (typeof REGIONS)[number];
export type CefrLevel = (typeof CEFR_LEVELS)[number];
export type Timeline = (typeof TIMELINES)[number];
export type MissionType = (typeof MISSION_TYPES)[number];
export type ContextCategory = (typeof CONTEXT_CATEGORIES)[number];
export type EventType = (typeof EVENT_TYPES)[number];
export type StudyKind = (typeof STUDY_KINDS)[number];
export type TeachingStyle = (typeof STYLES)[number];

export interface Weakness {
  tag: string;
  count: number;
}
