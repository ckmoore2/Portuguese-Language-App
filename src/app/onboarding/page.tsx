import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getUserId } from "@/lib/auth";
import { GOALS } from "@/lib/content/goals";
import { getDb } from "@/lib/db/client";
import { getLearner, listContext } from "@/lib/db/repo";
import { OnboardingForm } from "./OnboardingForm";

export const metadata: Metadata = { title: "Set up" };

export default async function OnboardingPage() {
  const userId = await getUserId();
  if (!userId) redirect("/login");
  const db = await getDb();
  const learner = await getLearner(db, userId);
  const facts = learner ? (await listContext(db, userId)).map((row) => row.factText) : [];
  return (
    <OnboardingForm
      initial={learner ? {
        region: learner.selectedRegion, cefr: learner.cefrLevel, timeline: learner.relocationTimeline, style: learner.pedagogy.preferredStyle,
        goals: GOALS.filter((goal) => facts.includes(goal.fact)).map((goal) => goal.id),
      } : null}
    />
  );
}
