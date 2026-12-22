import type { Metadata } from "next";
import { badgeProgress } from "@/lib/db/repo";
import { requireLearner } from "@/lib/learner";

export const metadata: Metadata = { title: "Badges" };

export default async function BadgesPage() {
  const { db, learner } = await requireLearner();
  const badges = await badgeProgress(db, learner.id);
  return (
    <section className="space-y-6">
      <h1>Badges</h1>
      <p>{badges.filter((badge) => badge.earnedAt).length} of {badges.length} earned. Only you can see these.</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {badges.map((badge) => (
          <li key={badge.id} className={badge.earnedAt ? "bg-kiosk px-4 py-3 text-white" : "border-2 border-dashed border-input px-4 py-3"}>
            <h2 className="text-2xl">{badge.title}</h2>
            <p>{badge.how}</p>
            <p className="text-sm">{badge.earnedAt ? `Earned ${badge.earnedAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : `${badge.at} of ${badge.need}`}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
