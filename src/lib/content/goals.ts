import type { MissionType } from "@/lib/domain";

/** Onboarding goals. Each one saves a sentence to user_context and moves its missions up the queue. */
export const GOALS = [
  { id: "eat_out", label: "Order food and feel at ease in cafés", fact: "Wants to order food and feel at ease in cafés.", missions: ["cascading_cafe"] },
  { id: "get_around", label: "Use trains, buses and the metro", fact: "Wants to use trains, buses and the metro with confidence.", missions: ["transit_ticket", "finding_way"] },
  { id: "find_home", label: "Rent an apartment", fact: "Wants to rent an apartment and talk with landlords.", missions: ["apartment_viewing"] },
  { id: "health", label: "Handle pharmacies and appointments", fact: "Wants to handle pharmacies and appointments.", missions: ["pharmacy_visit", "health_center"] },
  { id: "paperwork", label: "Get through paperwork and offices", fact: "Wants to get through paperwork and government offices.", missions: ["personal_details", "service_desk"] },
  { id: "community", label: "Make friends and find community", fact: "Wants to make friends and find community.", missions: ["meeting_people", "family_people"] },
  { id: "daily_life", label: "Shop and talk about my day", fact: "Wants to shop and talk about everyday life.", missions: ["market_day", "clothes_shop", "daily_routine"] },
  { id: "work", label: "Use Portuguese at work", fact: "Wants to use Portuguese at work.", missions: ["work_day"] },
] as const satisfies ReadonlyArray<{ id: string; label: string; fact: string; missions: readonly MissionType[] }>;

export type GoalId = (typeof GOALS)[number]["id"];
export const GOAL_IDS = GOALS.map((g) => g.id) as [GoalId, ...GoalId[]];

export function wantedMissions(savedFacts: readonly string[]): MissionType[] {
  return [...new Set(GOALS.filter((g) => savedFacts.includes(g.fact)).flatMap((g): readonly MissionType[] => g.missions))];
}
