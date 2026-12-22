import type { MissionType } from "@/lib/domain";

/** Onboarding goals. Each one saves a sentence to user_context and moves its missions up the queue. */
export const GOALS = [
  { id: "eat_out", label: "Order food and feel at ease in cafés", fact: "Wants to order food and feel at ease in cafés.", missions: ["cascading_cafe"] },
  { id: "get_around", label: "Use trains, buses and the metro", fact: "Wants to use trains, buses and the metro with confidence.", missions: ["transit_ticket"] },
  { id: "find_home", label: "Rent an apartment", fact: "Wants to rent an apartment and talk with landlords.", missions: ["apartment_viewing"] },
  { id: "health", label: "Handle pharmacies and appointments", fact: "Wants to handle pharmacies and appointments.", missions: ["pharmacy_visit"] },
  { id: "paperwork", label: "Get through paperwork and offices", fact: "Wants to get through paperwork and government offices.", missions: [] },
  { id: "community", label: "Make friends and find community", fact: "Wants to make friends and find community.", missions: ["cascading_cafe"] },
] as const satisfies ReadonlyArray<{ id: string; label: string; fact: string; missions: readonly MissionType[] }>;

export type GoalId = (typeof GOALS)[number]["id"];
export const GOAL_IDS = GOALS.map((g) => g.id) as [GoalId, ...GoalId[]];

const ALL_MISSIONS: readonly MissionType[] = ["cascading_cafe", "transit_ticket", "apartment_viewing", "pharmacy_visit"];

export function missionOrder(savedFacts: readonly string[]): MissionType[] {
  const wanted = GOALS.filter((g) => savedFacts.includes(g.fact)).flatMap((g): readonly MissionType[] => g.missions);
  return [...new Set([...wanted, ...ALL_MISSIONS])];
}
