import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getAccount } from "@/lib/auth";
import { GOALS } from "@/lib/content/goals";
import { REGION_PROFILES } from "@/lib/content/regions";
import { listContext, missionStats } from "@/lib/db/repo";
import type { CefrLevel, Timeline } from "@/lib/domain";
import { requireLearner } from "@/lib/learner";
import { AvatarPicker } from "./AvatarPicker";
import { NameForm } from "./NameForm";

export const metadata: Metadata = { title: "Profile" };

const LEVEL: Record<CefrLevel, string> = { A0: "Brand new", A1: "A1, a few phrases", A2: "A2, simple errands", B1: "B1, conversations", B2: "B2, comfortable" };
const TIMELINE: Record<Timeline, string> = {
  exploring: "Just exploring", within_6_months: "Within 6 months", within_1_year: "Within a year", later: "More than a year out", already_there: "Already in Portugal",
};

export default async function ProfilePage() {
  const { db, learner } = await requireLearner();
  const [account, facts, stats] = await Promise.all([getAccount(), listContext(db, learner.id), missionStats(db, learner.id)]);
  const known = new Set(facts.map((row) => row.factText));
  const rows = [
    ["Email", account?.email ?? "None in local mode"],
    ["Region", REGION_PROFILES[learner.selectedRegion].name],
    ["Portuguese level", LEVEL[learner.cefrLevel]],
    ["Timeline", TIMELINE[learner.relocationTimeline]],
    ["Goals", GOALS.filter((goal) => known.has(goal.fact)).map((goal) => goal.label).join("; ") || "None picked"],
    ["Missions played", String(stats.reduce((sum, row) => sum + row.plays, 0))],
    ["Learning since", new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(learner.createdAt)],
  ];
  return (
    <div className="space-y-10">
      <h1>{learner.displayName ? `${learner.displayName}'s profile` : "Your profile"}</h1>
      <AvatarPicker avatar={learner.avatar} />
      <NameForm name={learner.displayName} />
      <dl className="divide-y border-y">
        {rows.map(([term, value]) => (
          <div key={term} className="grid gap-x-6 py-3 sm:grid-cols-[12rem_1fr]"><dt className="font-semibold">{term}</dt><dd className="min-w-0 break-words">{value}</dd></div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-3">
        <Link href="/onboarding" className={buttonVariants({ size: "lg" })}>Change region, level or goals</Link>
        <Link href="/settings" className={buttonVariants({ size: "lg", variant: "outline" })}>Settings</Link>
      </div>
    </div>
  );
}
